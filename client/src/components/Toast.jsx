import React, { useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { animateEnter } from '../utils/motion';

export default function Toast({ message, type = 'success', onClose }) {
  const toastRef = useRef(null);

  useEffect(() => {
    if (!message) return;
    return animateEnter(toastRef.current, {
      translateY: [12, 0],
      scale: [0.97, 1],
      duration: 180,
    });
  }, [message, type]);

  if (!message) return null;

  return (
    <div ref={toastRef} className="fixed bottom-5 right-5 z-50">
      <div
        className={`flex items-center space-x-3 px-4 py-2.5 rounded-md modal-shadow border text-body-sm font-label ${
          type === 'success'
            ? 'bg-surface border-emerald-muted/50 text-graphite'
            : type === 'error'
            ? 'bg-surface border-danger/50 text-danger'
            : 'bg-surface border-primary/40 text-graphite'
        }`}
      >
        {type === 'success' ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-muted shrink-0" />
        ) : type === 'error' ? (
          <AlertCircle className="w-4 h-4 text-danger shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-primary shrink-0" />
        )}

        <span className="leading-snug">{message}</span>

        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-surface-subtle text-stone-grey hover:text-graphite transition-colors duration-quiet-snap"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
