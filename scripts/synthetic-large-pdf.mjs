// Owned, deterministic PDF fixture. No customer data or external file input.
export function syntheticLargePdf() {
 const stream=Buffer.from('%'+ '0'.repeat(21*1024*1024)+'\n');
 let pdf=Buffer.from('%PDF-1.4\n');const offsets=[0];
 const objects=[Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>'),Buffer.concat([Buffer.from('<< /Length '+stream.length+' >>\nstream\n'),stream,Buffer.from('endstream')])];
 for(let i=0;i<objects.length;i++){offsets.push(pdf.length);pdf=Buffer.concat([pdf,Buffer.from((i+1)+' 0 obj\n'),objects[i],Buffer.from('\nendobj\n')]);}
 const xref=pdf.length;return Buffer.concat([pdf,Buffer.from('xref\n0 5\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n')]);
}
