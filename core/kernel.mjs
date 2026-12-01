export class Kernel {
  constructor({ name = "local", root = process.cwd() } = {}) {
    this.name = name;
    this.root = root;
  }

  async run(task) {
    throw new Error(`Kernel '${this.name}' does not implement run(${task})`);
  }
}

export class LocalKernel extends Kernel {
  async run(task) {
    return { kernel: this.name, task, status: "available", mode: "local-read-only" };
  }
}

export function createKernel(config) {
  if (config.kernel === "local") return new LocalKernel(config);
  return new Kernel(config);
}
