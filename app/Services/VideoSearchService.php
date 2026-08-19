<?php

namespace App\Services;

use Illuminate\Support\Facades\File;
use RuntimeException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\Process;

class VideoSearchService
{
    protected string $binary;

    protected string $tempDirectory;

    public function __construct()
    {
        $this->binary = config('services.ytdlp.binary');

        $this->tempDirectory = storage_path(
            'app/ytdlp-temp'
        );
    }

    /**
     * Buscar videos.
     */
    public function buscar(
        string $query,
        int $limite = 10
    ): array {
        $query = trim($query);

        if ($query === '') {
            return [];
        }

        $limite = max(
            1,
            min($limite, 20)
        );






        $this->prepararDirectorioTemporal();

        $systemRoot =
            getenv('SystemRoot')
            ?: getenv('SYSTEMROOT')
            ?: 'C:\\Windows';

        $process = new Process(
            [
                $this->binary,
                '--ignore-config',
                '--flat-playlist',
                '--dump-single-json',
                '--no-warnings',

                '--extractor-retries',
                '5',

                '--socket-timeout',
                '15',

                "ytsearch{$limite}:{$query}",
            ],
            base_path(),
            [
                'TEMP' => $this->tempDirectory,
                'TMP' => $this->tempDirectory,
                'TMPDIR' => $this->tempDirectory,

                'SystemRoot' => $systemRoot,
                'WINDIR' => $systemRoot,
            ]
        );

        $process->setTimeout(60);

        try {
            $process->run();
        } catch (ProcessTimedOutException $exception) {
            throw new RuntimeException(
                'La búsqueda tardó demasiado tiempo. Inténtalo nuevamente.',
                previous: $exception
            );
        }






        if (!$process->isSuccessful()) {
            throw new RuntimeException(
                $this->crearMensajeError(
                    $process
                )
            );
        }

        $resultado = json_decode(
            $process->getOutput(),
            true
        );

        if (!is_array($resultado)) {
            throw new RuntimeException(
                'yt-dlp entregó una respuesta inválida.'
            );
        }

        $entries = $resultado['entries'] ?? [];

        if (!is_array($entries)) {
            return [];
        }

        return array_values(
            array_filter(
                array_map(
                    fn (array $video) =>
                        $this->normalizar($video),

                    $entries
                )
            )
        );
    }

    /**
     * Preparar un directorio temporal controlado
     * por nuestra aplicación.
     */
    private function prepararDirectorioTemporal(): void
    {
        File::ensureDirectoryExists(
            $this->tempDirectory
        );

        if (!is_dir($this->tempDirectory)) {
            throw new RuntimeException(
                'No fue posible crear el directorio temporal para yt-dlp.'
            );
        }

        if (!is_writable($this->tempDirectory)) {
            throw new RuntimeException(
                'El directorio temporal de yt-dlp no tiene permisos de escritura.'
            );
        }
    }

    /**
     * Crear un mensaje útil cuando yt-dlp falla.
     */
    private function crearMensajeError(
        Process $process
    ): string {
        $error = trim(
            $process->getErrorOutput()
        );

        if ($error === '') {
            $error = trim(
                $process->getOutput()
            );
        }

        if ($error === '') {
            return 'No fue posible realizar la búsqueda.';
        }

        return 'No fue posible realizar la búsqueda: '
            . $error;
    }

    /**
     * Normalizar un resultado de yt-dlp
     * al formato utilizado por nuestra aplicación.
     */
    private function normalizar(
        array $video
    ): ?array {
        $id = $video['id'] ?? null;
        $title = $video['title'] ?? null;

        if (!$id || !$title) {
            return null;
        }

        return [
            'id' => $id,

            'title' => $title,

            'author' =>
                $video['uploader']
                ?? $video['channel']
                ?? null,

            'duration' =>
                $video['duration']
                ?? null,

            'views' =>
                $video['view_count']
                ?? null,

            'thumbnail' =>
                $this->obtenerThumbnail(
                    $video
                ),

            'url' =>
                'https://www.youtube.com/watch?v='
                . $id,
        ];
    }

    /**
     * Obtener la mejor miniatura disponible.
     */
    private function obtenerThumbnail(
        array $video
    ): ?string {
        if (!empty($video['thumbnail'])) {
            return $video['thumbnail'];
        }

        $thumbnails =
            $video['thumbnails'] ?? [];

        if (!$thumbnails) {
            return null;
        }

        $thumbnail = end(
            $thumbnails
        );

        return $thumbnail['url'] ?? null;
    }
}