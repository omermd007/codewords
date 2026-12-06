export type StageTone = 'neutral' | 'red' | 'blue';

export function StageBackground({ tone }: { tone: StageTone }) {
  return (
    <div className="stage-bg" data-tone={tone} aria-hidden="true">
      <div className="stage-layer" data-layer="neutral" />
      <div className="stage-layer" data-layer="blue" />
      <div className="stage-layer" data-layer="red" />
      <div className="stage-dots stage-dots-lg" />
      <div className="stage-dots" />
      <div className="stage-vignette" />
    </div>
  );
}
