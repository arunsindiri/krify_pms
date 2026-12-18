// DEVELOPMENT-ONLY sample catalogue of spaces and projects (the sidebar tree,
// Figma 132:624 and 200:24). It is one self-consistent set: every project the
// sidebar or the Home dashboard lists exists here, so no link leads nowhere.
// There is no real record in it and it is never merged with API data.
export const SAMPLE_SPACES = [
  {
    id: 'bu-1',
    code: 'BU-1',
    name: 'BU-1',
    projects: [
      { id: 'roadscope', name: 'Roadscope' },
      { id: 'tuneconnect', name: 'TuneConnect' },
      { id: 'subzillo', name: 'Subzillo' },
      { id: 'creative-casting', name: 'Creative Casting' },
    ],
  },
  {
    id: 'bu-2',
    code: 'BU-2',
    name: 'BU-2',
    projects: [{ id: 'chits', name: 'Chits Mobile App' }],
  },
]
export const DEFAULT_SPACE = SAMPLE_SPACES[0]

export const spaceById = (id) => SAMPLE_SPACES.find((s) => s.id === id)

export function projectById(projectId) {
  for (const space of SAMPLE_SPACES) {
    const project = space.projects.find((p) => p.id === projectId)
    if (project) return { ...project, code: space.code, space }
  }
  return undefined
}
