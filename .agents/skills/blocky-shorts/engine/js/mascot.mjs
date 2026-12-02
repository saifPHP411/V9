// Canonical identity for the Stream Chaos protagonist. Shared by all backends.
export const MASCOT = Object.freeze({
  preset:'bob', mascot:true, skin:'#ffc184', shirt:'#d80b16', shirtDesign:'mascot', accent:'#f5f3f7',
  pants:'#29282e', shoes:'#f7f7f9', sleeves:'short', bottom:'pants',
  hair:'mascot', hairColor:'#803513', sunglasses:true, hat:null, hatColor:null,
  beard:null, mask:false, antenna:false, headphones:null, bowtie:null, suspenders:null, cape:null,
  extras:Object.freeze(['beautyMark']), expr:'mascotSmile'
});
export function resolveMascot(spec={}, name='npc') {
  if (String(name).toLowerCase() !== 'bob' && String(spec.preset).toLowerCase() !== 'bob' && spec.mascot !== true) return spec;
  // Only performance and detachable props may vary; do not inherit old wardrobe.
  return {...MASCOT, expr:spec.expr || MASCOT.expr, backpack:spec.backpack || null};
}
