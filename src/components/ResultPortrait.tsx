import type { CharacterId } from '../game/types';

// Eyelid contours in half-resolution artwork coordinates. Each pose has its
// own head angle, including the downward gaze of the exhausted fighters.
const lids = {
  soy: {
    win: 'M181 140 Q191 133 206 140 Q195 145 181 140 M222 141 L235 139 L233 143 Z',
    loss: 'M218 127 L240 137 Q228 143 218 127 M261 142 L271 137 Q268 146 261 142',
  },
  dylan: {
    win: 'M148 150 L162 140 Q158 151 148 150 M183 127 Q191 115 209 113 Q199 124 183 127',
    loss: 'M146 145 L161 151 Q152 157 146 145 M186 146 L210 132 Q202 151 186 146',
  },
  damian: {
    win: 'M139 98 Q153 96 166 110 Q150 105 139 98Z',
    loss: 'M242 146 L264 157 Q251 162 242 146 M279 163 L288 157 L285 166Z',
  },
  lorena: {
    win: 'M175 147 L185 148 Q180 165 175 147 M200 140 Q201 125 219 120 Q215 134 200 140',
    loss: 'M129 178 L144 180 Q139 188 129 178 M156 177 Q163 166 178 163 Q169 179 156 177',
  },
};

export function ResultPortrait({ id, slot, won }: { id: CharacterId; slot: 0 | 1; won: boolean }) {
  const pose = won ? 'win' : 'loss';
  const flip = (id === 'soy' || id === 'damian') !== (slot === 0);
  return (
    <div className="result-portrait" data-slot={slot} data-pose={pose} data-id={id} aria-hidden="true">
      <div style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
        <svg viewBox="0 0 384 512">
          <image width="384" height="512" href={`/assets/results/${id}-${pose}.webp`} />
          <path className="result-blink" d={lids[id][pose]} fill="#cf7446" stroke="#3d1a12" strokeWidth="1.6" />
        </svg>
      </div>
    </div>
  );
}
