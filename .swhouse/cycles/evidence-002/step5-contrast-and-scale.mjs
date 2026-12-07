const lin=c=>{c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
const L=h=>{const n=parseInt(h.slice(1),16);return 0.2126*lin(n>>16&255)+0.7152*lin(n>>8&255)+0.0722*lin(n&255)};
const cr=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)};
const bg='#0b0e17';
for(const c of ['#b3470f','#176b3a','#a11212','#0b5fa5','#6a3fa0','#444444','#333333','#777777','#555555']) console.log(c,'su',bg,cr(c,bg).toFixed(2));
// dimensione resa del testo SVG (unita viewBox -> px) a tre larghezze
for(const [name,px] of [['1280x720 (ruota 560px)',560],['1280x720 (ruota 583px, oggi)',583],['360 (ruota ~333px)',333]]){const s=px/640; console.log(name,'scala',s.toFixed(3),'| 9u='+(9*s).toFixed(1)+'px 11u='+(11*s).toFixed(1)+'px 12u='+(12*s).toFixed(1)+'px 20u='+(20*s).toFixed(1)+'px');}
// accumulo di alpha: due particelle sovrapposte sopra lo stesso testo
for(const a of [0.30,0.20]) console.log('alpha',a,'1 strato',a.toFixed(2),'2 strati',(1-(1-a)**2).toFixed(2),'3 strati',(1-(1-a)**3).toFixed(2),'(limite aria 0.45, bianco 0.39 da Step 3)');
// arco disponibile vs larghezza testo (mis. Edge, 9u: FUOCO · CARDINALE=83.2u, 11u Capricorno=53.4u)
console.log('banda segni radiale 54u (246-300); arco a r=273: '+(273*Math.PI/6).toFixed(0)+'u; etichetta 9u orizzontale 83.2u > 54u se il settore e a ore 3/9');

