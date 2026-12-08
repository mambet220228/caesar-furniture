"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export function DatabaseError({ reset }: { reset: () => void }) {
  return (
    <div className="container-app py-12">
      <div className="card mx-auto max-w-xl p-7 text-center sm:p-9">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-gold/30 bg-gold/8 text-gold">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-bone">Не удалось загрузить данные</h1>
        <p className="mt-3 text-sm leading-relaxed text-mute">
          Сервер работает, но база данных временно недоступна. Закройте другие копии CAESAR FURNITURE
          и нажмите «Повторить». Если ошибка останется, перезапустите START.bat.
        </p>
        <button type="button" onClick={reset} className="btn btn-gold mt-6 !px-6 !py-3">
          <RotateCcw className="h-4 w-4" aria-hidden />
          Повторить
        </button>
      </div>
    </div>
  );
}
