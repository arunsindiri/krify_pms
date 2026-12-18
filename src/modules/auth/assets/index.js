// Asset URLs of the auth module (exported from Figma, node 116:3).
export { default as krifyLogoMark } from '@/shared/assets/krify-logo-mark.svg'
export { default as googleLogo } from '@/modules/auth/assets/google-logo.svg'
export { default as backgroundCurve } from '@/modules/auth/assets/login-background-curve.svg'
export { default as featurePlan } from '@/modules/auth/assets/feature-plan.svg'
export { default as featureCollaborate } from '@/modules/auth/assets/feature-collaborate.svg'
export { default as featureDeliver } from '@/modules/auth/assets/feature-deliver.svg'

// The product dashboard illustration (Figma node 116:17), supplied by the
// design owner as a 2x raster (1854 by 1356, the 927 by 678 design-pixel export
// including its shadow margins). The glob also accepts an SVG export, and
// resolves to undefined when no file exists, so the page never breaks.
export const dashboardIllustration = Object.values(
  import.meta.glob('./dashboard-illustration.{svg,webp}', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
)[0]

// The same illustration split into a base picture and one sprite per animated
// element (original pixels, cut from the export above by masks), so the login
// page can animate the parts. `base` has those elements removed.
import baseLayer from '@/modules/auth/assets/illustration/base.webp'
import sprite1 from '@/modules/auth/assets/illustration/sprite-s1.webp'
import sprite2 from '@/modules/auth/assets/illustration/sprite-s2.webp'
import sprite3 from '@/modules/auth/assets/illustration/sprite-s3.webp'
import sprite4 from '@/modules/auth/assets/illustration/sprite-s4.webp'
import spriteChecklist from '@/modules/auth/assets/illustration/sprite-checklist.webp'
import spriteMilestone from '@/modules/auth/assets/illustration/sprite-milestone.webp'
import spriteSparkle from '@/modules/auth/assets/illustration/sprite-sparkle.webp'

export const dashboardIllustrationLayers = {
  base: baseLayer,
  sprites: {
    s1: sprite1,
    s2: sprite2,
    s3: sprite3,
    s4: sprite4,
    checklist: spriteChecklist,
    milestone: spriteMilestone,
    sparkle: spriteSparkle,
  },
}
