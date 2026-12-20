// This revision keeps every kernel file directly under kernel/.
export const kernelDirs={}
export function repoPath(name){
  if(name.includes('/')||!name.includes('.')||/\.(md|py)$/.test(name))return name
  return 'kernel/'+name
}
