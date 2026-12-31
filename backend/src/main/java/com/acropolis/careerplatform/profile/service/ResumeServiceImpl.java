package com.acropolis.careerplatform.profile.service;

import com.acropolis.careerplatform.profile.entity.ResumeFile;
import com.acropolis.careerplatform.profile.repository.ResumeFileRepository;
import java.io.*;
import java.util.*;
import java.util.zip.ZipInputStream;
import javax.xml.stream.*;
import org.apache.pdfbox.Loader;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class ResumeServiceImpl implements ResumeService {
    private final ResumeFileRepository files;
    public ResumeServiceImpl(ResumeFileRepository files) { this.files=files; }

    private boolean documentXml(byte[] xml) throws XMLStreamException {
        var parser=XMLInputFactory.newFactory();
        parser.setProperty(XMLInputFactory.SUPPORT_DTD,false);
        parser.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES,false);
        var reader=parser.createXMLStreamReader(new ByteArrayInputStream(xml));
        boolean root=false,body=false;
        try {
            while(reader.hasNext()) {
                int event=reader.next();
                if(event==XMLStreamConstants.DTD) return false;
                if(event!=XMLStreamConstants.START_ELEMENT) continue;
                if(!root) {
                    if(!"document".equals(reader.getLocalName()) ||
                        !Set.of("http://schemas.openxmlformats.org/wordprocessingml/2006/main",
                            "http://purl.oclc.org/ooxml/wordprocessingml/main").contains(reader.getNamespaceURI())) return false;
                    root=true;
                } else if("body".equals(reader.getLocalName())) body=true;
            }
            return root && body;
        } finally { reader.close(); }
    }

    private boolean valid(byte[] bytes,String name) throws IOException,XMLStreamException {
        if(name.endsWith(".pdf")) {
            if(bytes.length<5 || !new String(bytes,0,5,java.nio.charset.StandardCharsets.US_ASCII).equals("%PDF-")) return false;
            try(var pdf=Loader.loadPDF(bytes)) {
                return !pdf.isEncrypted() && pdf.getNumberOfPages()>0;
            }
        }
        if(!name.endsWith(".docx")) return false;
        boolean document=false,types=false,relations=false;
        int remaining=32*1024*1024, count=0;
        try(var zip=new ZipInputStream(new ByteArrayInputStream(bytes))) {
            byte[] buffer=new byte[8192];
            for(var entry=zip.getNextEntry();entry!=null;entry=zip.getNextEntry()) {
                String part=entry.getName();
                if(++count>1000 || part.toLowerCase(Locale.ROOT).endsWith("vbaproject.bin")) return false;
                boolean capture=part.equals("word/document.xml") || part.equals("[Content_Types].xml");
                var out=new ByteArrayOutputStream();
                for(int n;(n=zip.read(buffer))!=-1;) {
                    remaining-=n;
                    if(remaining<0) return false;
                    if(capture) out.write(buffer,0,n);
                }
                if(part.equals("word/document.xml")) document=documentXml(out.toByteArray());
                if(part.equals("_rels/.rels")) relations=true;
                if(part.equals("[Content_Types].xml")) types=out.toString(java.nio.charset.StandardCharsets.UTF_8)
                    .contains("application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml");
            }
        }
        return types && document && relations;
    }

    public Info upload(long owner,MultipartFile file) {
        if(file.isEmpty()) throw new ResponseStatusException(BAD_REQUEST);
        if(file.getSize()>5242880) throw new ResponseStatusException(PAYLOAD_TOO_LARGE);
        String name=Objects.toString(file.getOriginalFilename(),"").replace('\\','/');
        name=name.substring(name.lastIndexOf('/')+1).replaceAll("[^\\p{L}\\p{N} ._()-]","_").strip();
        if(name.length()>180) throw new ResponseStatusException(BAD_REQUEST);
        byte[] data;
        try {
            data=file.getBytes();
            if(!valid(data,name.toLowerCase(Locale.ROOT))) throw new IOException();
        } catch(IOException|XMLStreamException|RuntimeException invalid) {
            throw new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE);
        }
        var row=files.findByStudentId(owner).orElseGet(ResumeFile::new);
        row.studentId=owner;
        row.filename=name;
        row.revision=UUID.randomUUID();
        row.contents=data;
        return info(files.save(row));
    }

    private Info info(ResumeFile f) { return new Info(f.filename,f.contents.length,f.revision); }

    @Transactional(readOnly=true)
    public Info current(long owner) { return files.findByStudentId(owner).map(this::info).orElse(null); }

    private Download download(ResumeFile file) { return new Download(file.filename,file.contents); }
    private ResponseStatusException missing() { return new ResponseStatusException(NOT_FOUND); }

    @Transactional(readOnly=true)
    public Download download(long owner) {
        return download(files.findByStudentId(owner).orElseThrow(this::missing));
    }

    private ResumeFile selected(long owner,UUID revision) {
        return files.findByStudentId(owner).filter(f->f.revision.equals(revision))
            .orElseThrow(()->new ResponseStatusException(CONFLICT));
    }

    public void remove(long owner,UUID revision) { files.delete(selected(owner,revision)); }

    public String attach(long owner,UUID revision,long applicationId) {
        var source=selected(owner,revision);
        var copy=new ResumeFile();
        copy.applicationId=applicationId;
        copy.revision=UUID.randomUUID();
        copy.filename=source.filename;
        copy.contents=source.contents;
        files.save(copy);
        return copy.filename;
    }

    @Transactional(readOnly=true)
    public Download submitted(long applicationId) {
        return download(files.findByApplicationId(applicationId).orElseThrow(this::missing));
    }

    public void withdraw(long applicationId) { files.deleteByApplicationId(applicationId); }
}
