import { expect, it } from 'vitest';
import { commitScene, imagePoint, initialAnnotations, moveShape, sceneOf, validAnnotations, type Shape } from './annotations';
const mark:Shape={type:'arrow',points:[{x:100,y:80},{x:300,y:180}],color:'#d319e6',width:5,text:'',fontSize:32};
it('maps CSS coordinates through letterboxed image bounds and nested crops without DPR assumptions',()=>{
  expect(imagePoint({x:150,y:75},{left:50,top:25,width:200,height:100},{x:400,y:200,width:800,height:400})).toEqual({x:800,y:400});
  expect(imagePoint({x:-5,y:999},{left:50,top:25,width:200,height:100},{x:400,y:200,width:800,height:400})).toEqual({x:400,y:600});
});
it('snapshots moves and crops together, restores both on undo, and forks history on a new mark',()=>{
  let doc=initialAnnotations(1000,800);
  doc=commitScene(doc,{...sceneOf(doc),shapes:[mark]});
  doc=commitScene(doc,{...sceneOf(doc),shapes:[moveShape(mark,{x:40,y:30},1000,800)]});
  const moved=doc;
  doc=commitScene(doc,{...sceneOf(doc),crop:{x:40,y:30,width:800,height:600}});
  expect(sceneOf({...doc,index:doc.index-1})).toEqual(sceneOf(moved));
  const undone={...doc,index:1};
  expect(sceneOf(undone).shapes[0]).toEqual(mark);
  const fork=commitScene(undone,{...sceneOf(undone),shapes:[]});
  expect(fork.history).toHaveLength(3);expect(sceneOf(fork).crop.width).toBe(1000);
  expect(mark.points[0]).toEqual({x:100,y:80});
});
it('bounds history/model size and rejects unbounded, malformed or out-of-source annotations',()=>{
  const doc=initialAnnotations(1000,800);expect(validAnnotations(doc)).toBe(true);
  for(const bad of [{...doc,index:-1},{...doc,width:Infinity},{...doc,unknown:true},{...doc,history:[{crop:{x:0,y:0,width:1001,height:800},shapes:[]}]},{...doc,history:[{...sceneOf(doc),shapes:[{...mark,color:'url(secret)'}]}]},{...doc,history:[{...sceneOf(doc),shapes:[{...mark,points:[{x:-1,y:0},{x:1,y:1}]}]}]}])expect(validAnnotations(bad)).toBe(false);
  let bounded=doc;for(let i=0;i<50;i++)bounded=commitScene(bounded,sceneOf(bounded));
  expect(bounded.history).toHaveLength(40);expect(bounded.index).toBe(39);
  expect(()=>commitScene(doc,{...sceneOf(doc),shapes:Array.from({length:201},()=>mark)})).toThrow('limit');
});
