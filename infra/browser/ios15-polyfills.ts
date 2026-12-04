/**
 * Polyfills de runtime para o WebKit do iOS 15 (App Router).
 *
 * O Next 16 compila para `safari 16.4` (o padrao de browsers "baseline
 * widely available"). No iOS 15.8, o WebKit nao implementa alguns recursos de
 * runtime que o bundle usa. O Next embute um baseline de polyfills (fetch,
 * URL, Object.assign) e carrega so os necessarios, mas o que estiver fora
 * desse baseline e responsabilidade da aplicacao.
 *
 * Receitas oficiais do time do Next:
 * - https://nextjs.org/docs/architecture/supported-browsers ("Custom
 *   Polyfills" -> importe em `instrumentation-client.js`)
 * - https://github.com/vercel/next.js/discussions/93152 (o browserslist do
 *   app pode ser configurado, e o time confirma que polyfills extras sao
 *   por conta da aplicacao)
 *
 * Medido no iPhone 7 com iOS 15.8.8 (WebKit 605.1.15):
 *   Promise.withResolvers  ausente (Safari 17.4+)
 *   Object/Map.groupBy   ausente (Safari 17.4+)
 *   Array.toSorted etc.   ausente (Safari 16.0+)
 *   Set.union etc.        ausente (Safari 16.0+)
 *
 * IMPORTANTE: este arquivo roda no cliente ANTES da hidratacao, e so codigo
 * sincrono de nivel superior e executado a tempo. Por isso os polyfills sao
 * aplicados aqui de forma sincrona, com deteccao de recurso — nao em um
 * `import()` condicional, que resolveria depois da hidratacao comecar.
 */

type AnyRecord = Record<string, unknown>;

// ---------------------------------------------------------------- Promise

if (typeof Promise.withResolvers !== 'function') {
  Object.defineProperty(Promise, 'withResolvers', {
    configurable: true,
    writable: true,
    value: function withResolvers<T>() {
      let resolve!: (value: T | PromiseLike<T>) => void;
      let reject!: (reason?: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    },
  });
}

// --------------------------------------------------------------- groupBy

function groupByFallback<T>(
  items: Iterable<T>,
  keySelector: (item: T, index: number) => string | number | symbol,
): Map<string | number | symbol, T[]> {
  const result = new Map<string | number | symbol, T[]>();
  let index = 0;
  for (const item of items) {
    const key = keySelector(item, index++);
    const bucket = result.get(key);
    if (bucket) bucket.push(item);
    else result.set(key, [item]);
  }
  return result;
}

if (typeof Object.groupBy !== 'function') {
  Object.defineProperty(Object, 'groupBy', {
    configurable: true,
    writable: true,
    value: function groupBy<T>(
      items: Iterable<T>,
      keySelector: (item: T, index: number) => string | number | symbol,
    ) {
      const result = new Map<string | number | symbol, T[]>();
      let index = 0;
      for (const item of items) {
        const key = keySelector(item, index++);
        const bucket = result.get(key);
        if (bucket) bucket.push(item);
        else result.set(key, [item]);
      }
      return result;
    },
  });
}

// A lib de tipos do TS (ainda sem Map.groupBy) nao conhece a propriedade.
const mapPrototype = Map.prototype as unknown as AnyRecord;

if (typeof mapPrototype.groupBy !== 'function') {
  Object.defineProperty(mapPrototype, 'groupBy', {
    configurable: true,
    writable: true,
    value: function groupBy<T>(
      items: Iterable<T>,
      keySelector: (item: T, index: number) => string | number | symbol,
    ) {
      return groupByFallback(items, keySelector);
    },
  });
}

// ------------------------------------------------------- Array (ES2023)

if (typeof Array.prototype.toSorted !== 'function') {
  Object.defineProperty(Array.prototype, 'toSorted', {
    configurable: true,
    writable: true,
    value: function toSorted<T>(compare?: (a: T, b: T) => number): T[] {
      return [...this].sort(compare);
    },
  });
}

if (typeof Array.prototype.toReversed !== 'function') {
  Object.defineProperty(Array.prototype, 'toReversed', {
    configurable: true,
    writable: true,
    value: function toReversed<T>(): T[] {
      return [...this].reverse();
    },
  });
}

if (typeof Array.prototype.with !== 'function') {
  Object.defineProperty(Array.prototype, 'with', {
    configurable: true,
    writable: true,
    // "with" e palavra reservada em modo estrito: a funcao nao pode se
    // chamar assim.
    value: function arrayWith<T>(index: number, value: T): T[] {
      const copy = [...this] as T[];
      if (index < 0) index += copy.length;
      if (index < 0 || index >= copy.length) {
        throw new RangeError('Invalid index');
      }
      copy[index] = value;
      return copy;
    },
  });
}

// ---------------------------------------------------------- Set (ES2025)

if (typeof Set.prototype.union !== 'function') {
  Object.defineProperty(Set.prototype, 'union', {
    configurable: true,
    writable: true,
    value: function union<T>(other: Set<T>): Set<T> {
      const result = new Set<T>(this);
      for (const item of other) result.add(item);
      return result;
    },
  });
}

if (typeof Set.prototype.intersection !== 'function') {
  Object.defineProperty(Set.prototype, 'intersection', {
    configurable: true,
    writable: true,
    value: function intersection<T>(other: Set<T>): Set<T> {
      const result = new Set<T>();
      for (const item of this) if (other.has(item)) result.add(item);
      return result;
    },
  });
}

if (typeof Set.prototype.difference !== 'function') {
  Object.defineProperty(Set.prototype, 'difference', {
    configurable: true,
    writable: true,
    value: function difference<T>(other: Set<T>): Set<T> {
      const result = new Set<T>();
      for (const item of this) if (!other.has(item)) result.add(item);
      return result;
    },
  });
}

if (typeof Set.prototype.symmetricDifference !== 'function') {
  Object.defineProperty(Set.prototype, 'symmetricDifference', {
    configurable: true,
    writable: true,
    value: function symmetricDifference<T>(other: Set<T>): Set<T> {
      const result = new Set<T>();
      for (const item of this) if (!other.has(item)) result.add(item);
      for (const item of other) if (!this.has(item)) result.add(item);
      return result;
    },
  });
}

// ------------------------------------------------------------- Object

if (typeof Object.hasOwn !== 'function') {
  Object.defineProperty(Object, 'hasOwn', {
    configurable: true,
    writable: true,
    value: function hasOwn(target: AnyRecord, key: PropertyKey): boolean {
      return Object.prototype.hasOwnProperty.call(target, key);
    },
  });
}

// ------------------------------------------------------- URL / AbortSignal

// Safari 17+: o runtime do Next usa URL.canParse no cliente.
if (typeof URL.canParse !== 'function') {
  Object.defineProperty(URL, 'canParse', {
    configurable: true,
    writable: true,
    value: function canParse(url: string, base?: string): boolean {
      try {
        new URL(url, base);
        return true;
      } catch {
        return false;
      }
    },
  });
}

// Safari 16+: AbortSignal.timeout e usado pelos fetch com timeout.
if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout !== 'function') {
  Object.defineProperty(AbortSignal, 'timeout', {
    configurable: true,
    writable: true,
    value: function timeout(delay: number): AbortSignal {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new Error('TimeoutError')), delay);
      return controller.signal;
    },
  });
}

// Safari 18+: Promise.try.
if (typeof Promise.try !== 'function') {
  Object.defineProperty(Promise, 'try', {
    configurable: true,
    writable: true,
    value: function promiseTry<T>(fn: () => T): Promise<T> {
      return new Promise<T>((resolve, reject) => {
        try {
          resolve(fn());
        } catch (error) {
          reject(error);
        }
      });
    },
  });
}

// Safari 17+: RegExp.escape.
const regexpConstructor = RegExp as unknown as AnyRecord;
if (typeof regexpConstructor.escape !== 'function') {
  Object.defineProperty(regexpConstructor, 'escape', {
    configurable: true,
    writable: true,
    value: function escape(text: string): string {
      return text.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
    },
  });
}

// Safari 17+: Array.fromAsync.
if (typeof Array.fromAsync !== 'function') {
  Object.defineProperty(Array, 'fromAsync', {
    configurable: true,
    writable: true,
    value: async function fromAsync<T>(items: Iterable<T> | AsyncIterable<T>): Promise<T[]> {
      const out: T[] = [];
      for await (const item of items as AsyncIterable<T>) out.push(item);
      return out;
    },
  });
}

// Safari 17+: Array.prototype.group.
const arrayPrototype = Array.prototype as unknown as AnyRecord;
if (typeof arrayPrototype.group !== 'function') {
  Object.defineProperty(arrayPrototype, 'group', {
    configurable: true,
    writable: true,
    value: function group<T>(
      this: T[],
      keySelector: (item: T, index: number) => string | number | symbol,
    ): Map<string | number | symbol, T[]> {
      const result = new Map<string | number | symbol, T[]>();
      this.forEach((item, index) => {
        const key = keySelector(item, index);
        const bucket = result.get(key);
        if (bucket) bucket.push(item);
        else result.set(key, [item]);
      });
      return result;
    },
  });
}

// Mantém o arquivo como módulo ES: sem isto as declarações vazam para o escopo
// global do projeto e colidem com outras cópias de polyfills.
export {};
