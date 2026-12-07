import { useCallback, useEffect, useRef } from 'react';
import { useSettings } from '../context/SettingsContext';

const MODES = ['lenient', 'strict'];
const FONT_SIZES = [14, 16, 18];

export default function SettingsModal({ isOpen, onClose }) {
    const { settings, updateSetting } = useSettings();
    const modalRef = useRef(null);
    const previousFocusRef = useRef(null);
    const closeBtnRef = useRef(null);
    const modeRefs = useRef({});
    const autoIndentRef = useRef(null);
    const autoCloseRef = useRef(null);
    const soundRef = useRef(null);
    const fontSizeRefs = useRef({});
    const saveBtnRef = useRef(null);

    const handleClose = useCallback(() => {
        const prev = previousFocusRef.current;
        previousFocusRef.current = null;
        if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
            prev.focus();
        }
        onClose();
    }, [onClose]);

    // Auto-focus first setting on open and trap/handle keyboard navigation inside the modal
    useEffect(() => {
        if (!isOpen) return;

        previousFocusRef.current = document.activeElement;
        const rafId = requestAnimationFrame(() => {
            const initial = modalRef.current?.querySelector('[role="radio"][aria-checked="true"]') || modeRefs.current.lenient;
            initial?.focus();
        });

        return () => cancelAnimationFrame(rafId);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const getRowTarget = (rowIndex) => {
            switch (rowIndex) {
                case 0: return modeRefs.current[settings.mode] || modeRefs.current.lenient;
                case 1: return autoIndentRef.current;
                case 2: return autoCloseRef.current;
                case 3: return soundRef.current;
                case 4: return fontSizeRefs.current[settings.fontSize] || fontSizeRefs.current[16];
                case 5: return saveBtnRef.current;
                default: return null;
            }
        };

        const getCurrentRowIndex = (active) => {
            if (active === modeRefs.current.lenient || active === modeRefs.current.strict) return 0;
            if (active === autoIndentRef.current) return 1;
            if (active === autoCloseRef.current) return 2;
            if (active === soundRef.current) return 3;
            if (FONT_SIZES.some(size => active === fontSizeRefs.current[size])) return 4;
            if (active === saveBtnRef.current) return 5;
            return -1;
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                handleClose();
                return;
            }

            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handleClose();
                return;
            }

            if (e.key === 'Tab' && modalRef.current) {
                const focusables = Array.from(
                    modalRef.current.querySelectorAll('button:not([disabled]), [tabindex]:not([tabindex="-1"])')
                );
                if (focusables.length === 0) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
                return;
            }

            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const rowCount = 6;
                const current = getCurrentRowIndex(document.activeElement);
                const delta = e.key === 'ArrowDown' ? 1 : -1;
                const nextRow = current === -1
                    ? (e.key === 'ArrowDown' ? 0 : rowCount - 1)
                    : (current + delta + rowCount) % rowCount;
                getRowTarget(nextRow)?.focus();
                return;
            }

            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                const current = getCurrentRowIndex(document.activeElement);
                const delta = e.key === 'ArrowRight' ? 1 : -1;

                if (current === 0) {
                    e.preventDefault();
                    const idx = MODES.indexOf(settings.mode);
                    const nextMode = MODES[(idx + delta + MODES.length) % MODES.length];
                    updateSetting('mode', nextMode);
                    requestAnimationFrame(() => modeRefs.current[nextMode]?.focus());
                } else if (current === 1) {
                    e.preventDefault();
                    updateSetting('autoIndent', e.key === 'ArrowRight');
                } else if (current === 2) {
                    e.preventDefault();
                    updateSetting('autoCloseBrackets', e.key === 'ArrowRight');
                } else if (current === 3) {
                    e.preventDefault();
                    updateSetting('soundEnabled', e.key === 'ArrowRight');
                } else if (current === 4) {
                    e.preventDefault();
                    const idx = FONT_SIZES.indexOf(settings.fontSize);
                    const nextSize = FONT_SIZES[(idx + delta + FONT_SIZES.length) % FONT_SIZES.length];
                    updateSetting('fontSize', nextSize);
                    requestAnimationFrame(() => fontSizeRefs.current[nextSize]?.focus());
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, settings.mode, settings.fontSize, updateSetting, handleClose]);

    if (!isOpen) return null;

    return (
        <div
            onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in font-mono"
        >
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="settings-modal-title"
                className="bg-[#101118] border border-[#232738] rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl"
            >
                <div className="flex items-center justify-between pb-4 border-b border-[#1f2230]">
                    <h3 id="settings-modal-title" className="text-base font-bold text-white flex items-center gap-2">
                        <span>⚙️</span> Practice Settings
                    </h3>
                    <button
                        ref={closeBtnRef}
                        onClick={handleClose}
                        aria-label="Close settings"
                        className="text-[#6c7087] hover:text-white text-lg font-mono px-2 py-1 rounded transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        ✕
                    </button>
                </div>

                <div className="space-y-6 py-5">
                    {/* Typing Mode */}
                    <div>
                        <label className="text-white font-bold text-xs uppercase tracking-wider block mb-1">Typing Mode</label>
                        <p className="text-[#6c7087] text-xs mb-3">
                            Lenient marks mistakes in red without halting cursor. Strict forces you to fix errors before advancing.
                        </p>
                        <div role="radiogroup" aria-label="Typing Mode" className="grid grid-cols-2 gap-2">
                            <button
                                ref={(el) => { modeRefs.current.lenient = el; }}
                                role="radio"
                                aria-checked={settings.mode === 'lenient'}
                                onClick={() => updateSetting('mode', 'lenient')}
                                className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                    settings.mode === 'lenient'
                                        ? 'bg-primary/20 border-primary text-primary'
                                        : 'bg-[#09090d] border-[#1b1d28] text-[#6c7087] hover:text-white'
                                }`}
                            >
                                🟢 Lenient (Default)
                            </button>
                            <button
                                ref={(el) => { modeRefs.current.strict = el; }}
                                role="radio"
                                aria-checked={settings.mode === 'strict'}
                                onClick={() => updateSetting('mode', 'strict')}
                                className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                    settings.mode === 'strict'
                                        ? 'bg-primary/20 border-primary text-primary'
                                        : 'bg-[#09090d] border-[#1b1d28] text-[#6c7087] hover:text-white'
                                }`}
                            >
                                🔴 Strict
                            </button>
                        </div>
                    </div>

                    {/* Auto Indent */}
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-white font-bold text-xs">LeetCode Auto-Indent</div>
                            <div className="text-[#6c7087] text-[11px]">Enter auto-positions cursor at next line's code</div>
                        </div>
                        <button
                            ref={autoIndentRef}
                            role="switch"
                            aria-checked={settings.autoIndent}
                            aria-label="LeetCode Auto-Indent"
                            onClick={() => updateSetting('autoIndent', !settings.autoIndent)}
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#101118] ${
                                settings.autoIndent ? 'bg-primary' : 'bg-[#2b2f42]'
                            }`}
                        >
                            <div
                                className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                                    settings.autoIndent ? 'left-6' : 'left-1'
                                }`}
                            />
                        </button>
                    </div>

                    {/* Auto Close Brackets */}
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-white font-bold text-xs">Auto-Close Brackets</div>
                            <div className="text-[#6c7087] text-[11px]">Auto generates and steps over () {'{}'} [] ""</div>
                        </div>
                        <button
                            ref={autoCloseRef}
                            role="switch"
                            aria-checked={settings.autoCloseBrackets}
                            aria-label="Auto-Close Brackets"
                            onClick={() => updateSetting('autoCloseBrackets', !settings.autoCloseBrackets)}
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#101118] ${
                                settings.autoCloseBrackets ? 'bg-primary' : 'bg-[#2b2f42]'
                            }`}
                        >
                            <div
                                className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                                    settings.autoCloseBrackets ? 'left-6' : 'left-1'
                                }`}
                            />
                        </button>
                    </div>

                    {/* Mechanical Sound */}
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-white font-bold text-xs">Mechanical Key Audio</div>
                            <div className="text-[#6c7087] text-[11px]">Tactile click audio feedback</div>
                        </div>
                        <button
                            ref={soundRef}
                            role="switch"
                            aria-checked={settings.soundEnabled}
                            aria-label="Mechanical Key Audio"
                            onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)}
                            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#101118] ${
                                settings.soundEnabled ? 'bg-primary' : 'bg-[#2b2f42]'
                            }`}
                        >
                            <div
                                className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                                    settings.soundEnabled ? 'left-6' : 'left-1'
                                }`}
                            />
                        </button>
                    </div>

                    {/* Font Size */}
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="text-white font-bold text-xs">Code Font Size</label>
                            <span className="text-primary text-xs font-mono font-bold">{settings.fontSize}px</span>
                        </div>
                        <div role="radiogroup" aria-label="Code Font Size" className="grid grid-cols-3 gap-2">
                            {FONT_SIZES.map(size => (
                                <button
                                    key={size}
                                    ref={(el) => { fontSizeRefs.current[size] = el; }}
                                    role="radio"
                                    aria-checked={settings.fontSize === size}
                                    onClick={() => updateSetting('fontSize', size)}
                                    className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                                        settings.fontSize === size
                                            ? 'bg-primary/20 border-primary text-primary'
                                            : 'bg-[#09090d] border-[#1b1d28] text-[#6c7087] hover:text-white'
                                    }`}
                                >
                                    {size}px
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-[#1f2230] flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[#6c7087]">↑/↓ navigate · ←/→ or Space toggle · Esc close</span>
                    <button
                        ref={saveBtnRef}
                        onClick={handleClose}
                        className="bg-primary hover:bg-[#20dbff] text-[#07090e] px-5 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                        Save & Close
                    </button>
                </div>
            </div>
        </div>
    );
}
