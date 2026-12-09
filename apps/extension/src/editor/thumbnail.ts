// Downsample only the displayed thumbnail. The selected File remains the upload source.
export async function imageThumbnail(image:HTMLImageElement):Promise<Blob> {
  const edge=Math.min(192,Math.ceil(48*(devicePixelRatio||1)));
  const crop=Math.min(image.naturalWidth,image.naturalHeight);
  if(crop<1)throw Error('Image has no dimensions');
  let source=document.createElement('canvas');
  source.width=source.height=Math.min(crop,Math.max(512,edge));
  const context=source.getContext('2d');
  if(!context)throw Error('Thumbnail canvas unavailable');
  context.drawImage(image,(image.naturalWidth-crop)/2,(image.naturalHeight-crop)/2,crop,crop,0,0,source.width,source.height);
  try {
    // Successive halves avoid the severe aliasing of a single large CSS reduction.
    while(source.width/2>=edge){
      const next=document.createElement('canvas');
      next.width=next.height=Math.floor(source.width/2);
      const context=next.getContext('2d');
      if(!context)throw Error('Thumbnail canvas unavailable');
      context.drawImage(source,0,0,next.width,next.height);
      source.width=source.height=1;source=next;
    }
    const output=document.createElement('canvas');output.width=output.height=edge;
    try {
      const context=output.getContext('2d');
      if(!context)throw Error('Thumbnail canvas unavailable');
      context.drawImage(source,0,0,edge,edge);
      return await new Promise<Blob>((resolve,reject)=>output.toBlob(blob=>blob?resolve(blob):reject(Error('Thumbnail export unavailable')),'image/png'));
    } finally {output.width=output.height=1;}
  } finally {source.width=source.height=1;}
}
