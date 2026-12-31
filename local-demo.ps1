param([switch]$VerifyOnly)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
    if ((docker compose exec -T backend printenv SPRING_PROFILES_ACTIVE) -ne 'dev') {
        throw 'Demo accounts are only available in the local dev profile.'
    }
    $port = docker compose port backend 8080
    if ($port -notmatch '^127\.0\.0\.1:\d+$') {throw 'Local backend unavailable.'}
    $api="http://$port/api/v1"
    function Get-LocalDemoIdentity([string]$Tag,[string]$Role,[string]$Name) {
        $file=Join-Path $PSScriptRoot ".local-demo-$Tag.xml"
        if (!(Test-Path -LiteralPath $file)) {
            $email="$Tag-$([guid]::NewGuid().ToString('N').Substring(0,12))@example.invalid"
            $password=[guid]::NewGuid().ToString('N')
            $credential=[pscredential]::new($email,(ConvertTo-SecureString $password -AsPlainText -Force))
            $body=@{email=$email;name=$Name;password=$password}|ConvertTo-Json
            $new=Invoke-RestMethod "$api/auth/register" -Method Post -Body $body -ContentType application/json
            $id=[long]$new.id
            $assigned=docker compose exec -T db psql -U career -d career -Atqc "UPDATE users SET role='$Role',updated_at=now() WHERE id=$id AND email='$email' AND role='STUDENT' RETURNING role"
            if ($assigned -ne $Role) {throw 'Role setup failed.'}
            $credential | Export-Clixml -LiteralPath $file
        } else { $credential=Import-Clixml -LiteralPath $file }
        $login=@{email=$credential.UserName;password=$credential.GetNetworkCredential().Password}|ConvertTo-Json
        $pair=Invoke-RestMethod "$api/auth/login" -Method Post -ContentType application/json -Body $login
        $headers=@{Authorization="Bearer $($pair.accessToken)"}
        $me=Invoke-RestMethod "$api/auth/me" -Headers $headers
        if($me.role -ne $Role){throw 'Unexpected demo role.'}
        if($VerifyOnly){Write-Host "$Tag verified"} else {
            Write-Host "$Role  $($credential.UserName)  $($credential.GetNetworkCredential().Password)"
        }
        return @{id=[long]$me.id;headers=$headers}
    }
    $admin=Get-LocalDemoIdentity admin ADMIN 'Demo Administrator'
    $college=Get-LocalDemoIdentity college COLLEGE 'Demo College'
    $student=Get-LocalDemoIdentity learner STUDENT 'Demo Learner'
    $peer=Get-LocalDemoIdentity peer STUDENT 'Demo Peer'
    $marker=Join-Path $PSScriptRoot '.local-demo-seeded'
    if(!(Test-Path -LiteralPath $marker)){
        $cid=$college.id
        $sid=$student.id
        $pid2=$peer.id
        $sql=@"
BEGIN;
INSERT INTO department(college_id,name,programme) VALUES ($cid,'Computer Science','BTech'),($cid,'Information Technology','BTech') ON CONFLICT DO NOTHING;
INSERT INTO roster(department_id,student_id) SELECT id,CASE WHEN name='Computer Science' THEN $sid ELSE $pid2 END FROM department WHERE college_id=$cid AND name IN ('Computer Science','Information Technology') AND programme='BTech' ON CONFLICT DO NOTHING;
INSERT INTO training_program(department_id,skill_id,title,starts,ends)
SELECT d.id,s.id,'Java practice lab',current_date,current_date+14 FROM department d CROSS JOIN skills s
WHERE d.college_id=$cid AND d.name='Computer Science' AND s.name='Java' AND NOT EXISTS (SELECT 1 FROM training_program p WHERE p.department_id=d.id);
INSERT INTO training_enrollment(program_id,department_id,student_id,status)
SELECT p.id,p.department_id,$sid,'ENROLLED' FROM training_program p JOIN roster r ON r.department_id=p.department_id WHERE r.student_id=$sid AND p.title='Java practice lab' ON CONFLICT DO NOTHING;
COMMIT;
"@
        $sql | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U career -d career -q
        if($LASTEXITCODE -ne 0){throw 'Roster setup failed.'}
        $quiz=Invoke-RestMethod "$api/assessments" -Headers $student.headers | ForEach-Object {$_} | Where-Object title -eq 'Java essentials' | Select-Object -First 1
        if($quiz){
            $player=Invoke-RestMethod "$api/assessments/$($quiz.id)/attempts" -Method Post -Headers $student.headers
            $endpoint="$api/attempts/$($player.attempt.id)"
            $null=Invoke-RestMethod "$endpoint/answers" -Headers $student.headers -Method Put -ContentType application/json -Body '{"question":0,"choice":1}'
            $null=Invoke-RestMethod "$endpoint/submit" -Headers $student.headers -Method Put
        }
        'Local training fixtures installed' | Set-Content $marker -Encoding ascii
    }
    $null=Invoke-RestMethod "$api/admin/users" -Headers $admin.headers
    $info=Invoke-RestMethod "$api/college/analytics/readiness?roleId=1" -Headers $college.headers
    Write-Host "Department reports: $($info.Count)"
    & "$PSScriptRoot/local-recruiter.ps1" -VerifyOnly:$VerifyOnly
} finally { Pop-Location }
