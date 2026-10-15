"use client";

import { useRef, useState } from "react";
import { Kanban, NotePencil, PencilSimpleLine, Plus, Sparkle } from "@phosphor-icons/react";
import {
  ITEM_STATUSES,
  STATUS_LABELS,
  type DeskItem,
  type DeskStarter,
  type ItemType,
} from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { StatusDot, TypeChip, previewText, timeAgo } from "./ui";

const CARD_W = 264;
const CARD_H = 180;
const DRAG_THRESHOLD = 4;

interface Props {
  items: DeskItem[];
  accent: string;
  starters: DeskStarter[];
  highlightId: string | null;
  onOpen: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onArrange: (positions: { id: string; x: number; y: number }[]) => void;
  onCreate: (type: ItemType, x?: number, y?: number) => void;
  onStarter: (s: DeskStarter) => void;
}

export default function DeskCanvas({
  items,
  accent,
  starters,
  highlightId,
  onOpen,
  onMove,
  onArrange,
  onCreate,
  onStarter,
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const [showColumns, setShowColumns] = useState(false);
  const [drag, setDrag] = useState<{
    id: string;
    dx: number;
    dy: number;
    sx: number;
    sy: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(
    null,
  );

  const placed = items.map((it, i) => ({
    ...it,
    x: drag?.id === it.id ? drag.x : it.canvas_x ?? 32 + (i % 4) * 292,
    y: drag?.id === it.id ? drag.y : it.canvas_y ?? 80 + Math.floor(i / 4) * 212,
  }));
  const width = Math.max(1400, ...placed.map((p) => p.x + CARD_W + 320));
  const height = Math.max(900, ...placed.map((p) => p.y + CARD_H + 320));

  const onPointerDown = (e: React.PointerEvent, it: (typeof placed)[number]) => {
    if (e.button !== 0) return;
    const board = boardRef.current?.getBoundingClientRect();
    if (!board) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({
      id: it.id,
      dx: e.clientX - board.left - it.x,
      dy: e.clientY - board.top - it.y,
      sx: it.x,
      sy: it.y,
      x: it.x,
      y: it.y,
      moved: false,
    });
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const board = boardRef.current?.getBoundingClientRect();
    if (!board) return;
    const x = Math.max(0, Math.round(e.clientX - board.left - drag.dx));
    const y = Math.max(0, Math.round(e.clientY - board.top - drag.dy));
    const moved = drag.moved || Math.abs(x - drag.sx) + Math.abs(y - drag.sy) > DRAG_THRESHOLD;
    if (moved && showColumns) setShowColumns(false);
    setDrag({ ...drag, x, y, moved });
  };

  const onPointerUp = () => {
    if (!drag) return;
    if (drag.moved) onMove(drag.id, drag.x, drag.y);
    else onOpen(drag.id);
    setDrag(null);
  };

  const arrangeByStatus = () => {
    const positions: { id: string; x: number; y: number }[] = [];
    ITEM_STATUSES.forEach((status, col) => {
      items
        .filter((it) => it.status === status)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .forEach((it, row) => positions.push({ id: it.id, x: 32 + col * 312, y: 104 + row * 200 }));
    });
    onArrange(positions);
    setShowColumns(true);
  };

  const addNoteAt = (e: React.MouseEvent) => {
    if (e.target !== boardRef.current) return;
    const board = boardRef.current.getBoundingClientRect();
    onCreate("note", Math.max(0, Math.round(e.clientX - board.left - CARD_W / 2)), Math.max(0, Math.round(e.clientY - board.top - 40)));
  };

  return (
    <div className="relative h-full min-h-0">
      {/* Toolbar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between p-3">
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-line bg-card/95 p-1 shadow-ap backdrop-blur">
          <ToolbarButton onClick={() => onCreate("note")} icon={<NotePencil className="h-4 w-4" />} label="Note" />
          <ToolbarButton onClick={() => onCreate("doc")} icon={<Plus className="h-4 w-4" />} label="Doc" />
          <span className="mx-0.5 h-5 w-px bg-line" aria-hidden />
          <ToolbarButton
            onClick={arrangeByStatus}
            icon={<Kanban className="h-4 w-4" />}
            label="Arrange by status"
            disabled={items.length === 0}
          />
        </div>
        <p className="pointer-events-auto hidden self-center rounded-full bg-card/90 px-3 py-1 text-[11px] text-ink-faint shadow-sm backdrop-blur md:block">
          Drag to arrange · double-click empty space for a note
        </p>
      </div>

      <div className="h-full overflow-auto overscroll-contain">
        <div
          ref={boardRef}
          onDoubleClick={addNoteAt}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(null)}
          className="relative select-none"
          style={{
            width: items.length === 0 ? "100%" : width,
            height: items.length === 0 ? "auto" : height,
            minHeight: "100%",
            backgroundColor: "var(--ap-bg-muted)",
            backgroundImage: "radial-gradient(circle, rgb(13 13 18 / 0.13) 1px, transparent 1.2px)",
            backgroundSize: "22px 22px",
          }}
        >
          {showColumns &&
            ITEM_STATUSES.map((s, col) => (
              <span
                key={s}
                className="absolute text-[10px] font-bold uppercase tracking-[0.18em] text-ink-faint"
                style={{ left: 36 + col * 312, top: 80 }}
              >
                {STATUS_LABELS[s]}
              </span>
            ))}

          {placed.map((it) => (
            <CanvasCard
              key={it.id}
              item={it}
              accent={accent}
              x={it.x}
              y={it.y}
              dragging={drag?.id === it.id && drag.moved}
              highlight={highlightId === it.id}
              onPointerDown={(e) => onPointerDown(e, it)}
              onOpen={() => onOpen(it.id)}
            />
          ))}

          {items.length === 0 && (
            <div className="flex justify-center px-4 pb-6 pt-20" data-testid="desk-empty-state">
            <div className="w-full max-w-[460px] rounded-2xl border border-line bg-card p-6 text-center shadow-ap">
              <span
                className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ background: `${accent}14`, color: accent }}
              >
                <Sparkle className="h-5 w-5" weight="duotone" />
              </span>
              <h3 className="mt-3 font-display text-lg font-bold">Your canvas is empty</h3>
              <p className="mt-1 text-sm text-ink-soft">
                Everything the agent makes lands here. Start with one of these:
              </p>
              <div className="mt-4 flex flex-col gap-2">
                {starters.map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => onStarter(s)}
                    className="rounded-ap border border-line px-3 py-2 text-sm font-medium text-ink transition hover:border-brand/50 hover:text-brand"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  icon,
  label,
  disabled,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-muted hover:text-ink disabled:opacity-40"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function CanvasCard({
  item,
  accent,
  x,
  y,
  dragging,
  highlight,
  onPointerDown,
  onOpen,
}: {
  onOpen: () => void;
  item: DeskItem;
  accent: string;
  x: number;
  y: number;
  dragging: boolean;
  highlight: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
}) {
  const note = item.type === "note";
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Open ${item.title}`}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={cn(
        "absolute flex cursor-grab flex-col rounded-xl border p-3.5 text-left transition-shadow touch-none",
        note ? "border-amber-200 bg-amber-50" : "border-line bg-card",
        dragging
          ? "z-20 cursor-grabbing shadow-[0_24px_48px_-16px_rgb(13_13_18/0.35)] ring-2 ring-brand/30"
          : "shadow-[0_1px_2px_rgb(13_13_18/0.06),0_8px_20px_-12px_rgb(13_13_18/0.18)] hover:shadow-[0_2px_4px_rgb(13_13_18/0.06),0_16px_32px_-14px_rgb(13_13_18/0.28)]",
        highlight && "animate-message-in ring-2 ring-offset-2",
      )}
      style={{
        left: x,
        top: y,
        width: CARD_W,
        height: CARD_H,
        ...(highlight ? { ["--tw-ring-color" as string]: accent } : {}),
      }}
    >
      <div className="flex items-center justify-between gap-2">
        {note ? (
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700">Note</span>
        ) : (
          <TypeChip type={item.type} accent={accent} />
        )}
        <StatusDot status={item.status} />
      </div>
      <p className="mt-2 line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink">{item.title}</p>
      <p className={cn("mt-1 line-clamp-3 text-xs leading-relaxed", note ? "text-amber-900/80" : "text-ink-soft")}>
        {previewText(item.body, 180) || "Empty — click to write."}
      </p>
      <div className="mt-auto flex items-center gap-1.5 pt-2 text-[10px] text-ink-faint">
        {item.source === "agent" ? (
          <Sparkle className="h-3 w-3" weight="fill" style={{ color: accent }} aria-hidden />
        ) : (
          <PencilSimpleLine className="h-3 w-3" aria-hidden />
        )}
        {item.source === "agent" ? "Agent" : "You"} · {timeAgo(item.updated_at)}
      </div>
    </div>
  );
}
