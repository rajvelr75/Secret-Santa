import { useEffect, useState } from "react";

const MAX_ITEMS = 5;

export default function WishlistEditor({ value = [], onChange }) {
  const [items, setItems] = useState(() => (value.length ? value : ["", "", ""]));

  useEffect(() => {
    const cleaned = items.map((item) => item.trim()).filter(Boolean);
    onChange?.(cleaned);
  }, [items, onChange]);

  const updateItem = (index, nextValue) => {
    setItems((prev) => {
      const clone = [...prev];
      clone[index] = nextValue;
      return clone;
    });
  };

  const addSlot = () => {
    setItems((prev) => (prev.length < MAX_ITEMS ? [...prev, ""] : prev));
  };

  const removeSlot = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={index} className="group relative">
            <input
              className="w-full bg-transparent border-b border-white/20 px-2 py-2 text-white placeholder:text-white/30 focus:border-red-400 focus:outline-none transition-colors text-lg"
              value={item}
              onChange={(event) => updateItem(index, event.target.value)}
              placeholder={`Wish #${index + 1}...`}
              maxLength={80}
            />
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => removeSlot(index)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                title="Remove item"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      {items.length < MAX_ITEMS && (
        <button
          type="button"
          onClick={addSlot}
          className="text-sm text-white/50 hover:text-white transition-colors flex items-center gap-2 mt-2 group"
        >
          <span className="w-6 h-6 rounded-full border border-white/20 flex items-center justify-center text-xs group-hover:border-white/50">+</span>
          Add another wish
        </button>
      )}
    </div>
  );
}