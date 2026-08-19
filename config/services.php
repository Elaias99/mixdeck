<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'music_library' => [
        'name' => env('MUSIC_LIBRARY_NAME', 'Biblioteca musical'),
        'url' => env('MUSIC_LIBRARY_URL'),
        'api_key' => env('MUSIC_LIBRARY_API_KEY'),
        'username' => env('MUSIC_LIBRARY_USERNAME'),
        'password' => env('MUSIC_LIBRARY_PASSWORD'),
        'client' => env('MUSIC_LIBRARY_CLIENT', 'mixdeck'),
        'version' => env('MUSIC_LIBRARY_VERSION', '1.16.1'),
    ],

];
