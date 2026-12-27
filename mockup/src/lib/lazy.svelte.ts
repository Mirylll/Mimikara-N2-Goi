/**
 * Tải component theo nhu cầu (code-splitting) và giữ trạng thái đã tải.
 * Dùng chung cho SearchDialog và FlashcardDialog để không lặp logic `loading`.
 */
export function createLazyLoader<T>(importer: () => Promise<{ default: T }>) {
  let component = $state<T | null>(null);
  let loading = false;

  function load() {
    if (component || loading) return;
    loading = true;
    void importer()
      .then((mod) => {
        component = mod.default;
      })
      .finally(() => {
        loading = false;
      });
  }

  return {
    get component() {
      return component;
    },
    load,
  };
}
