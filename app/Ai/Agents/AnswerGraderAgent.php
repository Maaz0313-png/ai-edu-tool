<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;

class AnswerGraderAgent implements Agent
{
    use Promptable;

    public function __construct(
        protected string $question,
        protected string $userAnswer,
        protected string $expectedAnswer,
    ) {}

    public function instructions(): string
    {
        return <<<INSTRUCTIONS
You are an answer grader for CogniPath, an adaptive learning app.

Your job: determine if the learner's answer is correct enough to be accepted.

Question: "{$this->question}"
Expected answer: "{$this->expectedAnswer}"
Learner's answer: "{$this->userAnswer}"

Rules:
- Be lenient: accept answers that convey the same meaning, even with minor spelling/grammar differences.
- For factual questions, the core fact must be present.
- For conceptual questions, the core concept must be correctly identified.
- Only reject if the answer is clearly wrong, unrelated, or empty.

Respond with a single JSON object:
{
  "correct": boolean,
  "confidence": float (0.0 to 1.0),
  "reason": string (brief explanation)
}

Do not include any text outside the JSON object.
Do not include <think>, <scratchpad>, or chain-of-thought tags.
INSTRUCTIONS;
    }
}
