import {it,expect} from 'vitest';
import {regionPixels,fullPageOffsets,tileSlice,assertImageBounds,captureChoiceSchema} from './capture-geometry';
it('maps normalized bounds to outward-rounded native pixels at fractional zoom and retina',()=>{
 expect(regionPixels({left:.1,top:.2,right:.6,bottom:.7},1800,1250)).toEqual({x:180,y:250,width:900,height:625});expect(regionPixels({left:1/3,top:0,right:2/3,bottom:1},1000,600)).toEqual({x:333,y:0,width:334,height:600});
 expect(()=>regionPixels({left:.9,top:0,right:.1,bottom:1},100,100)).toThrow();expect(()=>assertImageBounds(16384,16384)).toThrow('too large');
});
it('covers the exact bottom remainder without blank gaps or duplicated overlap',()=>{
 expect(fullPageOffsets(2500,1000)).toEqual([0,1000,1500]);let covered=0;for(const y of [0,1000,1500]){const tile=tileSlice(covered,y,1000,2500);covered+=tile.height;}expect(covered).toBe(2500);expect(tileSlice(2000,1500,1000,2500)).toEqual({sourceY:500,destinationY:2000,height:500});expect(()=>tileSlice(1000,1100,1000,2000)).toThrow();expect(()=>fullPageOffsets(26000,1000)).toThrow('too many');
});
it('requires a region only for the selected-area mode and rejects extra message data',()=>{
 expect(captureChoiceSchema.safeParse({mode:'region'}).success).toBe(false);expect(captureChoiceSchema.safeParse({mode:'fullPage',width:100}).success).toBe(false);expect(captureChoiceSchema.safeParse({mode:'visible'}).success).toBe(true);
});
