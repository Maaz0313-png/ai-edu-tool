<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;

$email = 'kilotest@example.com';
$user = User::where('email', $email)->first();
if (! $user) {
    echo "NO USER\n";
    exit(1);
}

// Use Laravel's testing helpers to simulate requests as the user.
$req = Request::create('/dashboard', 'GET');
$req->setUserResolver(fn () => $user);

$response = $app->handle($req);
echo 'GET /dashboard => '.$response->getStatusCode()."\n";

$req2 = Request::create('/sessions', 'GET');
$req2->setUserResolver(fn () => $user);
$response2 = $app->handle($req2);
echo 'GET /sessions => '.$response2->getStatusCode()."\n";

$req3 = Request::create('/topics', 'GET');
$req3->setUserResolver(fn () => $user);
$response3 = $app->handle($req3);
echo 'GET /topics => '.$response3->getStatusCode()."\n";

echo "Done.\n";
