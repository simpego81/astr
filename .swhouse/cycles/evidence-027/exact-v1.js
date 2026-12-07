(function(g){
  // exact-v1: only + - * / (ECMAScript-exact). x = -gamma*dt with gamma in [0,10], dt=1/240 => x in [-0.0417, 0]
  var C=[1,1,1/2,1/6,1/24,1/120,1/720,1/5040,1/40320,1/362880,1/3628800,1/39916800,1/479001600];
  g.expExact=function(x){var r=C[12];for(var i=11;i>=0;i--){r=r*x+C[i];}return r;};
  // cbrt for t=n/200 in (0, 25]: fixed-count Newton from a fixed seed; no data-dependent branches
  g.cbrtExact=function(t){if(t===0)return 0;var y=t>1?t/3:1;for(var i=0;i<80;i++){y=(2*y+t/(y*y))/3;}return y;};
})(typeof globalThis!=='undefined'?globalThis:window);
