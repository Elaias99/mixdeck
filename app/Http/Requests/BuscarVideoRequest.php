<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class BuscarVideoRequest extends FormRequest
{
    /**
     * Determinar si el usuario puede realizar esta petición.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Preparar los datos antes de validarlos.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'q' => trim((string) $this->input('q', '')),
        ]);
    }

    /**
     * Reglas de validación.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'q' => [
                'required',
                'string',
                'min:2',
                'max:200',
            ],

            'limite' => [
                'sometimes',
                'integer',
                'min:1',
                'max:20',
            ],
        ];
    }

    /**
     * Mensajes personalizados de validación.
     */
    public function messages(): array
    {
        return [
            'q.required' => 'Debes escribir algo para realizar la búsqueda.',
            'q.string' => 'La búsqueda debe ser un texto válido.',
            'q.min' => 'La búsqueda debe contener al menos 2 caracteres.',
            'q.max' => 'La búsqueda no puede superar los 200 caracteres.',

            'limite.integer' => 'El límite de resultados debe ser un número entero.',
            'limite.min' => 'Debes solicitar al menos 1 resultado.',
            'limite.max' => 'No puedes solicitar más de 20 resultados.',
        ];
    }

    /**
     * Nombres amigables para los campos.
     */
    public function attributes(): array
    {
        return [
            'q' => 'búsqueda',
            'limite' => 'límite de resultados',
        ];
    }
}