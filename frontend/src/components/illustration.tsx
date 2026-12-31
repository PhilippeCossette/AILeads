import { cn } from '#/lib/utils'

// Original size of each file in public/illustration, so its space is kept
// while it loads.
const SIZES = {
  connexion: [832, 500],
  'mot-de-passe': [800, 645],
  'courriel-envoye': [891, 800],
  bienvenue: [800, 484],
  entreprise: [741, 393],
  'renvoi-appel': [501, 800],
  texto: [677, 800],
  termine: [896, 641],
  'aucun-lead': [744, 417],
  'aucun-resultat': [648, 632],
} as const
export type IllustrationName = keyof typeof SIZES

type Props = {
  name: IllustrationName
  // The box: a width, or a width and a height. The image is never stretched.
  className: string
}

// Decorative image in its light or dark version. CSS picks the version from
// the theme class, which is set before the first paint: no flash. Lazy, so
// the hidden version is never downloaded.
export function Illustration({ name, className }: Props) {
  const [width, height] = SIZES[name]
  const image = { alt: '', width, height, loading: 'lazy' } as const
  return (
    <div className={cn('shrink-0', className)}>
      <img
        {...image}
        src={`/illustration/${name}.svg`}
        className="h-full w-full object-contain dark:hidden"
      />
      <img
        {...image}
        src={`/illustration/${name}-sombre.svg`}
        className="hidden h-full w-full object-contain dark:block"
      />
    </div>
  )
}
