// Magic wand: selects the connected area of identical color on the current layer.
function wandAt(p){
  var d=cel().getImageData(0,0,CW,CH).data,s=(p.y*CW+p.x)*4,t=[d[s],d[s+1],d[s+2],d[s+3]],seen=new Uint8Array(CW*CH),q=[p.y*CW+p.x],x0=p.x,x1=p.x,y0=p.y,y1=p.y;
  function same(k){return near(d,k*4,t)}
  seen[q[0]]=1;
  while(q.length){
    var k=q.pop(),x=k%CW,y=(k-x)/CW;
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(o){
      var X=x+o[0],Y=y+o[1];if(X<0||Y<0||X>=CW||Y>=CH)return;
      var j=Y*CW+X;if(!seen[j]&&same(j)){seen[j]=1;q.push(j)}
    });
  }
  var w=x1-x0+1,h=y1-y0+1,m=new Uint8Array(w*h);
  for(var y=0;y<h;y++)for(var x=0;x<w;x++)m[y*w+x]=seen[(y+y0)*CW+x+x0];
  sel={x:x0,y:y0,w:w,h:h,mask:m};
}
