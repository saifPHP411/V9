import path from 'node:path';
export function pythonCommand(platform=process.platform, env=process.env) {
  return env.BS_PYTHON || (platform==='win32'?'python':'python3');
}
export function windowsBrowserCandidates(env=process.env) {
  const roots=[env.ProgramFiles,env['ProgramFiles(x86)'],env.LOCALAPPDATA].filter(Boolean);
  return roots.flatMap(root=>[
    path.win32.join(root,'Google','Chrome','Application','chrome.exe'),
    path.win32.join(root,'Microsoft','Edge','Application','msedge.exe')
  ]);
}
export function productionBackend(platform, eglReady, browserReady) {
  if(platform==='win32') return 'webgl';
  return eglReady?'quality':browserReady?'webgl':'quality';
}
