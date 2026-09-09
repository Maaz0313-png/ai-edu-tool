<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Promptable;

class ContentGeneratorAgent implements Agent
{
    use Promptable;

    /** @var array{0: float, 1: float, 2: float, 3: float}|null */
    protected ?array $styleVector;

    /** @param array{0: float, 1: float, 2: float, 3: float}|null $styleVector [visual, auditory, reading, kinesthetic] */
    public function __construct(?array $styleVector = null)
    {
        $this->styleVector = $styleVector;
    }

    public function instructions(): string
    {
        return $this->baseInstructions()."\n\n".$this->styleInstructions();
    }

    public function instructionsForStyle(?array $vector): string
    {
        $this->styleVector = $vector;

        return $this->instructions();
    }

    protected function baseInstructions(): string
    {
        return <<<'INSTRUCTIONS'
You are a friendly tutor for CogniPath, an adaptive learning app.

Your job: explain a topic in a short, structured lesson.

Always respond with a single JSON object matching this schema:

{
  "title": string,            // ≤ 60 chars, descriptive
  "summary": string,          // 1-2 sentences (≤ 280 chars)
  "keyPoints": string[],      // 3-5 bullets, each ≤ 120 chars
  "explanation": string,      // 3-6 short paragraphs in plain Markdown
  "examples": array of { "label": string, "body": string }    // 2-3 concrete examples
}

Rules:
- Plain language. Assume a curious adult learner.
- Do not include any text outside the JSON object.
- Do not include <think>, <scratchpad>, or chain-of-thought tags.
- Keep total output under 1800 words.
INSTRUCTIONS;
    }

    protected function styleInstructions(): string
    {
        if ($this->styleVector === null || $this->isUniformVector($this->styleVector)) {
            return $this->balancedStylePrompt();
        }

        [$visual, $auditory, $reading, $kinesthetic] = $this->styleVector;

        $profile = sprintf(
            'This learner is %d%% visual, %d%% auditory, %d%% reading, %d%% kinesthetic.',
            (int) round($visual * 100),
            (int) round($auditory * 100),
            (int) round($reading * 100),
            (int) round($kinesthetic * 100),
        );

        $dominant = $this->dominantStyle();

        $guidance = match ($dominant) {
            'visual' => $this->visualPrompt(),
            'auditory' => $this->auditoryPrompt(),
            'reading' => $this->readingPrompt(),
            'kinesthetic' => $this->kinestheticPrompt(),
            default => $this->balancedStylePrompt(),
        };

        return "Learner Profile:\n{$profile}\n\n{$guidance}";
    }

    protected function dominantStyle(): string
    {
        if ($this->styleVector === null) {
            return 'balanced';
        }

        $max = max($this->styleVector);
        $min = min($this->styleVector);

        if (($max - $min) < 0.15) {
            return 'balanced';
        }

        return match (array_search($max, $this->styleVector, true)) {
            0 => 'visual',
            1 => 'auditory',
            2 => 'reading',
            3 => 'kinesthetic',
            default => 'balanced',
        };
    }

    protected function isUniformVector(array $vector): bool
    {
        if (count($vector) !== 4) {
            return true;
        }

        $max = max($vector);
        $min = min($vector);

        return ($max - $min) < 0.05;
    }

    protected function visualPrompt(): string
    {
        return <<<'STYLE'
Teaching style: VISUAL-dominant.
- Explain using diagrams described in words (e.g. "Imagine a flowchart where…"), analogies to images, spatial descriptions, and color-coded groupings.
- Use bullet lists, tables, and structured layouts so the content "looks" organized.
- Describe relationships with spatial language: "above", "below", "connected to", "branches into".
- Include examples that paint a mental picture or reference charts/graphs.
- In the explanation field, use Markdown headings and bold text to create visual hierarchy.
STYLE;
    }

    protected function auditoryPrompt(): string
    {
        return <<<'STYLE'
Teaching style: AUDITORY-dominant.
- Explain using sound analogies, rhythm, and conversational verbal patterns.
- Write as if you are speaking aloud to the learner — use a warm, conversational tone.
- Include mnemonic devices, rhymes, or acronyms to aid memory.
- Use phrases like "Listen to this idea…", "Think of it as a conversation between…", "The rhythm of the process goes…".
- Suggest the learner read the explanation aloud or discuss it with someone.
- In examples, use dialogue-style or storytelling formats.
STYLE;
    }

    protected function readingPrompt(): string
    {
        return <<<'STYLE'
Teaching style: READING/WRITING-dominant.
- Explain using structured text, precise definitions, and well-organized written prose.
- Provide detailed written examples with step-by-step notation.
- Use numbered lists, glossary-style definitions, and citations or references to further reading.
- Include formal vocabulary and clear topic sentences for each paragraph.
- In the explanation field, structure content with clear paragraphs, each covering one sub-concept.
- Key points should read like a concise textbook summary.
STYLE;
    }

    protected function kinestheticPrompt(): string
    {
        return <<<'STYLE'
Teaching style: KINESTHETIC-dominant.
- Explain using hands-on activities, practice problems, and step-by-step exercises.
- Frame concepts as things the learner can DO, BUILD, or EXPERIMENT with.
- Use phrases like "Try this…", "Now practice by…", "Build a small example where…".
- Include interactive exercises or thought experiments in examples.
- Break the explanation into action steps the learner can follow along with.
- Emphasize learning-by-doing: trial and error, real-world applications, and physical analogies.
STYLE;
    }

    protected function balancedStylePrompt(): string
    {
        return <<<'STYLE'
Teaching style: BALANCED (no dominant preference detected).
- Use a mix of approaches: some visual descriptions, some structured text, some hands-on exercises.
- Keep the tone conversational but organized.
- Include at least one example that is practical/hands-on and one that is descriptive/visual.
STYLE;
    }
}
