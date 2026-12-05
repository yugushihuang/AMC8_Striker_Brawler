import { FormEvent, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { validateProfileInput } from '../utils/gameEngine';

interface LoginScreenProps {
  initialName: string;
  initialNum: number;
  onLogin: (name: string, num: number) => void;
}

const POPULAR_NUMBERS = [19, 10, 7, 9, 11] as const;

export function LoginScreen({ initialName, initialNum, onLogin }: LoginScreenProps) {
  const [name, setName] = useState(initialName);
  const [numStr, setNumStr] = useState(String(initialNum));
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateProfileInput(name, numStr);
    if (!res.valid) {
      setError(res.error);
      return;
    }
    setError(null);
    onLogin(res.name, res.num);
  };

  return (
    <main
      className="flex min-h-screen w-full items-center justify-center bg-[#081018] px-4 py-8 sm:px-8"
      data-testid="login-screen"
    >
      <div className="grid w-full max-w-4xl grid-cols-1 items-stretch overflow-hidden rounded-3xl border border-white/10 bg-[#0E1822] shadow-2xl md:grid-cols-12">
        {/* Left: Jeremy holding soccer ball in #19 jersey */}
        <div className="relative flex items-center justify-center bg-[#0B1520] md:col-span-6">
          {!imgFailed ? (
            <img
              src="/src/assets/images/jeremy_warriors_19_1796439062840.jpg"
              alt="Jeremy wearing Warriors number 19 soccer jersey hugging a soccer ball"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full max-h-[540px] w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-80 w-full flex-col items-center justify-center bg-gradient-to-b from-[#102438] to-[#0B1822] p-8 text-center md:h-full">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-400 bg-emerald-500/20 font-display text-4xl font-bold text-white">
                #{numStr || '19'}
              </div>
              <p className="mt-4 font-display text-2xl font-bold text-white">STRIKER AMC 8</p>
            </div>
          )}
        </div>

        {/* Right: Clean Student Sign-In Form */}
        <div className="flex flex-col justify-center p-7 sm:p-10 md:col-span-6">
          <div>
            <h1 className="font-display text-4xl font-bold tracking-wide text-white sm:text-5xl">
              STRIKER AMC 8
            </h1>
            <p className="mt-2 text-base text-slate-300">Ready for kickoff?</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="login-player-name"
                className="block text-sm font-semibold text-slate-200"
              >
                Your Name
              </label>
              <input
                id="login-player-name"
                type="text"
                maxLength={16}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter your name"
                autoComplete="given-name"
                className="mt-2 h-12 w-full rounded-xl border border-white/15 bg-[#0A121A] px-4 text-base font-medium text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-jersey-num"
                  className="text-sm font-semibold text-slate-200"
                >
                  Jersey Number
                </label>
                <div className="flex items-center gap-1.5">
                  {POPULAR_NUMBERS.map((n) => {
                    const active = numStr === String(n);
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setNumStr(String(n));
                          if (error) setError(null);
                        }}
                        className={`h-8 min-w-[36px] rounded-lg px-2 font-mono text-xs font-bold transition-colors ${
                          active
                            ? 'bg-emerald-500 text-slate-950'
                            : 'border border-white/12 bg-[#0A121A] text-slate-300 hover:border-emerald-400/60 hover:text-white'
                        }`}
                      >
                        #{n}
                      </button>
                    );
                  })}
                </div>
              </div>
              <input
                id="login-jersey-num"
                type="number"
                min={1}
                max={99}
                value={numStr}
                onChange={(e) => {
                  setNumStr(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-2 h-12 w-full rounded-xl border border-white/15 bg-[#0A121A] px-4 font-mono text-base font-bold text-amber-300 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            {error && (
              <p className="text-sm font-medium text-rose-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              data-testid="login-submit-btn"
              className="mt-2 inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#090D12] bg-amber-400 px-6 font-display text-2xl font-bold tracking-wide text-slate-950 shadow-[0_4px_0_#92400E] transition-transform hover:bg-amber-300 active:translate-y-0.5"
            >
              <span>Let&apos;s Play</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
