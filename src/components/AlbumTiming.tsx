import { Clock3 } from "lucide-react";
import { albumCopy } from "@/lib/photo-album/copy";
import type { Lang } from "@/lib/types";

// Each remaining photo runs sequentially. Include a minute for final assembly.
function estimate(photos: number) {
  return Math.floor(photos * 1.5 + 1) + "–" + (photos * 2 + 1);
}

export function AlbumTiming({
  lang,
  count,
  mode = "quote",
}: {
  lang: Lang;
  count: number;
  mode?: "intro" | "quote" | "working" | "assembling";
}) {
  const t = albumCopy(lang);
  const range = estimate(Math.max(1, mode === "working" ? count : count - 1));
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-[#e8d5b6] bg-[#fff7e9] p-3.5 text-sm leading-relaxed text-[#674526]">
      <Clock3 size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div>
        {mode === "intro" ? (
          t(
            "Первый кадр обычно готов за 1–3 минуты. После оплаты на альбом из {0} фото понадобится ещё около {1} мин. При высокой нагрузке обработка может занять больше времени.",
            count,
            range,
          )
        ) : mode === "quote" ? (
          <>
            <strong>
              {t("После оплаты на обработку уйдёт примерно {0} мин.", range)}
            </strong>{" "}
            {t("При высокой нагрузке обработка может занять больше времени.")}
          </>
        ) : (
          <>
            {mode === "working" && count > 0 && (
              <strong>
                {t(
                  "Осталось примерно {0} мин. При высокой нагрузке это может занять больше времени.",
                  range,
                )}{" "}
              </strong>
            )}
            {t(
              "Можно закрыть страницу. Когда фильм будет готов, отправим ссылку на вашу почту.",
            )}
          </>
        )}
      </div>
    </div>
  );
}
