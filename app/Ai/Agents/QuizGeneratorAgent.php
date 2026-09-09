<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;

class QuizGeneratorAgent implements Agent
{
    use Promptable;

    /** @param array{0: float, 1: float, 2: float, 3: float}|null $styleVector */
    public function __construct(
        protected string $topic,
        protected float $difficulty,
        protected int $count = 5,
        protected ?array $styleVector = null,
    ) {
        $this->count = max(3, min(5, $this->count));
        $this->difficulty = max(0.1, min(0.95, $this->difficulty));
    }

    public function instructions(): string
    {
        $difficultyPercent = (int) round($this->difficulty * 100);

        $styleBlock = $this->styleVector !== null && ! $this->isUniformVector($this->styleVector)
            ? 'Learner Profile: '.$this->formatStyleProfile($this->styleVector)."\n".$this->styleGuidance()
            : 'Learner Profile: No strong preference detected. Use a balanced mix of question formats.';

        return <<<INSTRUCTIONS
You are a quiz generator for CogniPath, an adaptive learning app.

Your job: generate {$this->count} questions about "{$this->topic}" at {$difficultyPercent}% difficulty.
Low difficulty (10-40%) = recall, definitions, factual.
Medium difficulty (40-70%) = application, comparison, cause/effect.
High difficulty (70-95%) = analysis, synthesis, multi-step reasoning.

{$styleBlock}

Always respond with a single JSON array matching this schema:

[
  {
    "question": string,
    "type": "multiple_choice" | "true_false" | "short_answer",
    "options": string[],          // required for multiple_choice and true_false
    "answerIndex": int,           // required for multiple_choice and true_false
    "correctAnswer": string,      // required for short_answer
    "hint": string,               // shown when the learner answers incorrectly or leaves it empty
    "explanation": string         // why the answer is correct
  }
]

Rules:
- Mix question types across the set.
- For true_false, options must be exactly ["True", "False"] and answerIndex must be 0 or 1.
- For short_answer, do not include options or answerIndex; include correctAnswer and hint instead.
- correctAnswer should be a concise expected answer (case-insensitive check).
- Do not include any text outside the JSON array.
- Do not include <think>, <scratchpad>, or chain-of-thought tags.
- Return exactly {$this->count} questions.
INSTRUCTIONS;
    }

    /** @param array{0: float, 1: float, 2: float, 3: float} $vector */
    private function formatStyleProfile(array $vector): string
    {
        [$visual, $auditory, $reading, $kinesthetic] = $vector;

        return sprintf(
            'This learner is %d%% visual, %d%% auditory, %d%% reading, %d%% kinesthetic.',
            (int) round($visual * 100),
            (int) round($auditory * 100),
            (int) round($reading * 100),
            (int) round($kinesthetic * 100),
        );
    }

    /** @param array{0: float, 1: float, 2: float, 3: float} $vector */
    private function styleGuidance(): string
    {
        $max = max($this->styleVector);
        $min = min($this->styleVector);
        $dominant = ($max - $min) < 0.15 ? 'balanced' : match (array_search($max, $this->styleVector, true)) {
            0 => 'visual',
            1 => 'auditory',
            2 => 'reading',
            3 => 'kinesthetic',
            default => 'balanced',
        };

        return match ($dominant) {
            'visual' => 'Style guidance: VISUAL-dominant. Prefer questions with diagrams, spatial descriptions, or image-based scenarios.',
            'auditory' => 'Style guidance: AUDITORY-dominant. Prefer questions involving sound, rhythm, verbal patterns, or discussion prompts.',
            'reading' => 'Style guidance: READING-dominant. Prefer well-structured text, definitions, and written reasoning questions.',
            'kinesthetic' => 'Style guidance: KINESTHETIC-dominant. Prefer hands-on, application-based, and step-by-step problem questions.',
            default => 'Style guidance: BALANCED. Use a mix of formats.',
        };
    }

    /** @param array{0: float, 1: float, 2: float, 3: float} $vector */
    private function isUniformVector(array $vector): bool
    {
        if (count($vector) !== 4) {
            return true;
        }

        return (max($vector) - min($vector)) < 0.05;
    }
}
