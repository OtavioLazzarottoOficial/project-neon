import { ExternalLink, Video } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { youtubeEmbedUrl, youtubeId, youtubeSearchUrl } from '@/features/fitness/utils/youtube'

interface ExerciseVideoProps {
  name: string
  videoUrl: string | null
}

/** Vídeo do exercício (YouTube, sem cookies até dar play) ou, sem vídeo, o atalho para buscar um. */
export function ExerciseVideo({ name, videoUrl }: ExerciseVideoProps) {
  const id = videoUrl ? youtubeId(videoUrl) : null

  if (id) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-muted">
        <iframe
          src={youtubeEmbedUrl(id)}
          title={`Vídeo: ${name}`}
          className="size-full"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          // A página usa "no-referrer"; o player do YouTube precisa saber o site para tocar
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    )
  }

  return (
    <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/50 p-4 text-center">
      <Video className="size-7 text-muted-foreground" />
      <p className="max-w-xs text-sm text-muted-foreground">
        Ainda sem vídeo. Busque um no YouTube e cole o link abaixo para ele aparecer aqui.
      </p>
      <Button asChild variant="outline" size="sm">
        <a href={youtubeSearchUrl(name)} target="_blank" rel="noreferrer">
          Buscar no YouTube
          <ExternalLink />
        </a>
      </Button>
    </div>
  )
}
