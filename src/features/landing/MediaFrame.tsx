import { cn } from '@/lib/utils'

/**
 * A browser-like frame around a picture or, later, a screen recording.
 *
 * Pictures live in `public/landing/<name>-light.jpg` and `-dark.jpg` (1280 x 800) and follow
 * the app theme. To swap in a recording, pass `video="/landing/<name>.mp4"` (optionally
 * `videoDark`): it plays muted, looped and inline, with the picture as the poster.
 */
export function MediaFrame({
  name,
  title,
  alt,
  video,
  videoDark,
  className,
}: {
  name: string
  title: string
  alt: string
  video?: string
  videoDark?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border bg-card shadow-lg ring-1 ring-foreground/5',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="flex items-center gap-1.5 border-b bg-muted/60 px-3.5 py-2.5"
      >
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="size-2.5 rounded-full bg-foreground/15" />
        <span className="mx-auto rounded-md bg-background/70 px-3 py-0.5 font-mono text-[11px] text-muted-foreground">
          {title}
        </span>
        <span className="w-10" />
      </div>
      <Media name={name} alt={alt} video={video} theme="light" className="dark:hidden" />
      <Media
        name={name}
        alt={alt}
        video={videoDark ?? video}
        theme="dark"
        className="hidden dark:block"
      />
    </div>
  )
}

function Media({
  name,
  alt,
  video,
  theme,
  className,
}: {
  name: string
  alt: string
  video?: string
  theme: 'light' | 'dark'
  className?: string
}) {
  const poster = `/landing/${name}-${theme}.jpg`
  if (video) {
    return (
      <video
        className={cn('block aspect-[8/5] w-full object-cover', className)}
        src={video}
        poster={poster}
        aria-label={alt}
        autoPlay
        muted
        loop
        playsInline
      />
    )
  }
  return (
    <img
      src={poster}
      alt={alt}
      width={1280}
      height={800}
      loading="lazy"
      decoding="async"
      className={cn('block aspect-[8/5] w-full object-cover object-top', className)}
    />
  )
}
