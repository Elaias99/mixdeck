<?php

namespace App\Http\Controllers;

use App\Http\Requests\BuscarVideoRequest;
use App\Services\VideoSearchService;
use Illuminate\Http\JsonResponse;
use RuntimeException;
use Throwable;

class VideoSearchController extends Controller
{
    /**
     * Servicio encargado de realizar
     * las búsquedas de videos.
     */
    public function __construct(
        protected VideoSearchService $videoSearchService
    ) {
    }

    /**
     * Buscar videos a partir de una consulta.
     */
    public function buscar(BuscarVideoRequest $request): JsonResponse
    {
        $datos = $request->validated();

        $query = $datos['q'];

        $limite = $this->obtenerLimite(
            $datos
        );

        try {
            $resultados = $this->videoSearchService
                ->buscar(
                    query: $query,
                    limite: $limite
                );

            return $this->respuestaExitosa(
                resultados: $resultados,
                query: $query,
                limite: $limite
            );

        } catch (RuntimeException $exception) {
            return $this->respuestaError(
                mensaje: $exception->getMessage(),
                status: 502
            );

        } catch (Throwable $exception) {
            report($exception);

            return $this->respuestaError(
                mensaje: 'Ocurrió un error inesperado al realizar la búsqueda.',
                status: 500
            );
        }
    }

    /**
     * Obtener el límite solicitado.
     *
     * Si no viene especificado utilizamos
     * 10 resultados por defecto.
     */
    private function obtenerLimite(array $datos): int
    {
        return (int) ($datos['limite'] ?? 10);
    }

    /**
     * Construir una respuesta exitosa.
     */
    private function respuestaExitosa(
        array $resultados,
        string $query,
        int $limite
    ): JsonResponse {
        return response()->json([
            'success' => true,

            'data' => $resultados,

            'meta' => [
                'query' => $query,
                'limite' => $limite,
                'total' => count($resultados),
            ],
        ]);
    }

    /**
     * Construir una respuesta de error.
     */
    private function respuestaError(
        string $mensaje,
        int $status
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $mensaje,
        ], $status);
    }
}