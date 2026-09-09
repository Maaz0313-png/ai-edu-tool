<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;

class TestAgent implements Agent
{
    use Promptable;

    public function instructions(): string
    {
        return 'You are a test assistant. Reply with one short sentence.';
    }
}
