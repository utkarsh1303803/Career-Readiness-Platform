param([switch]$AccountsOnly,[switch]$ShowLogins)
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try{
 if((docker compose exec -T backend printenv SPRING_PROFILES_ACTIVE) -ne 'dev' -or (docker compose port backend 8080) -ne '127.0.0.1:8080'){throw 'Requires local dev backend'}
 $path='.local-demo-campus.xml'
 if(!(Test-Path $path)){
   $batch=[guid]::NewGuid().ToString('N').Substring(0,10)
   $people=foreach($i in 1..124){
     $email="campus-$batch-$i@example.invalid"
     [pscredential]::new($email,(ConvertTo-SecureString ([guid]::NewGuid().ToString('N')) -AsPlainText -Force))
   }
   $people | Export-Clixml -LiteralPath $path
 }
 $accounts=@(Import-Clixml -LiteralPath $path)
 if($accounts.Count -ne 124){throw 'Invalid local demo account list'}
 if($ShowLogins){
   foreach($i in 1,2,3,4,5,6,121,122,123,124){
     $c=$accounts[$i-1]
     Write-Host "$i $($c.UserName) $($c.GetNetworkCredential().Password)"
   }
   return
 }
 $rec=Import-Clixml -LiteralPath '.local-recruiter.xml'
 $college=Import-Clixml -LiteralPath '.local-demo-college.xml'
 $inputData=@{recruiter=$rec.UserName;college=$college.UserName;only=[bool]$AccountsOnly;accounts=@($accounts | ForEach-Object {@{email=$_.UserName;password=$_.GetNetworkCredential().Password}})}
 $inputData | ConvertTo-Json -Depth 5 -Compress | node local-campus.mjs
 if($LASTEXITCODE){throw 'Campus seed failed'}
}finally{Pop-Location}
