import {z} from 'zod';
export const regionSchema=z.strictObject({left:z.number().min(0).max(1),top:z.number().min(0).max(1),right:z.number().min(0).max(1),bottom:z.number().min(0).max(1)}).refine(v=>v.right>v.left&&v.bottom>v.top);
export const captureChoiceSchema=z.discriminatedUnion('mode',[
 z.strictObject({mode:z.literal('visible')}),z.strictObject({mode:z.literal('region'),region:regionSchema}),z.strictObject({mode:z.literal('fullPage')})
]);
export type CaptureChoice=z.infer<typeof captureChoiceSchema>;
export const MAX_CAPTURE_PIXELS=20_000_000,MAX_CAPTURE_AXIS=16384,MAX_CAPTURE_TILES=25;
export function assertImageBounds(width:number,height:number){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>MAX_CAPTURE_AXIS||height>MAX_CAPTURE_AXIS||width*height>MAX_CAPTURE_PIXELS)throw Error('This capture is too large for the editor. Choose a region or visible area.');}
export function regionPixels(region:z.infer<typeof regionSchema>,width:number,height:number){
 regionSchema.parse(region);const x=Math.floor(region.left*width),y=Math.floor(region.top*height),right=Math.min(width,Math.ceil(region.right*width)),bottom=Math.min(height,Math.ceil(region.bottom*height));const w=right-x,h=bottom-y;assertImageBounds(w,h);return {x,y,width:w,height:h};
}
export function fullPageOffsets(height:number,viewport:number){if(!Number.isFinite(height)||!Number.isFinite(viewport)||viewport<=0||height<viewport)throw Error('Could not measure the full page.');const count=Math.ceil(height/viewport);if(count>MAX_CAPTURE_TILES)throw Error('This page needs too many captures. Choose a region or visible area.');return Array.from({length:count},(_,i)=>Math.min(i*viewport,height-viewport));}
export function tileSlice(covered:number,y:number,imageHeight:number,total:number){if(![covered,y,imageHeight,total].every(Number.isInteger)||y>covered||y+imageHeight<=covered)throw Error('The page moved unexpectedly during capture. Retry after it settles.');return {sourceY:covered-y,destinationY:covered,height:Math.min(total-covered,imageHeight-(covered-y))};}
