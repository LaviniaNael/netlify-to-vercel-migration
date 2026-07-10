import chalk from 'chalk';
import ora from 'ora';

class Logger {
  info(msg: string) {
    console.log(chalk.blue('ℹ'), msg);
  }

  success(msg: string) {
    console.log(chalk.green('✔'), msg);
  }

  warn(msg: string) {
    console.log(chalk.yellow('⚠'), msg);
  }

  error(msg: string | Error) {
    const message = msg instanceof Error ? msg.message : msg;
    console.log(chalk.red('✖'), chalk.red(message));
    if (msg instanceof Error && msg.stack) {
      console.log(chalk.red(msg.stack));
    }
  }

  spinner(text: string) {
    return ora(text).start();
  }
}

export const logger = new Logger();
