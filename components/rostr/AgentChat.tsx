"use client";

import React, { useState } from "react";
import { useChat } from "ai/react";
import { ReadinessBadge } from "./ReadinessBadge";

export function AgentChat() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/chat",
  });

  return (
    <div className="flex flex-col h-[600px] w-full max-w-3xl mx-auto border rounded-xl overflow-hidden bg-card text-card-foreground shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/40">
        <div className="flex items-center gap-2">
          <div className="font-semibold text-sm">ROSTR Agent Console</div>
          <span className="text-xs text-muted-foreground">One Must Act + Jev</span>
        </div>
        <ReadinessBadge score={100} foundationWhole={true} />
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground space-y-2">
            <div className="text-2xl font-bold text-foreground">What is the goal today?</div>
            <p className="text-sm max-w-md">
              Type your task. The Jev &amp; One Must Act router will parse, audit, and compile your goal into an executable run.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground border"
                }`}
              >
                <div className="font-semibold text-xs mb-1 opacity-70">
                  {m.role === "user" ? "You" : "ROSTR Agent"}
                </div>
                <div className="whitespace-pre-wrap">{m.content}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Composer */}
      <form onSubmit={handleSubmit} className="p-3 border-t bg-muted/20 flex gap-2">
        <input
          value={input}
          onChange={handleInputChange}
          placeholder="State your goal (0 -> 1 -> 2–99 -> 100)..."
          className="flex-1 px-4 py-2 text-sm bg-background border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-lg disabled:opacity-50 hover:bg-primary/90 transition-colors"
        >
          {isLoading ? "Running..." : "Execute"}
        </button>
      </form>
    </div>
  );
}
