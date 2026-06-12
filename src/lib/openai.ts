import "server-only";

import OpenAI from "openai";

const DEFAULT_OPENAI_MODEL = "gpt-5.5";

export class OpenAIConfigurationError extends Error {
  constructor() {
    super(
      "OPENAI_API_KEY is not configured. Add it to .env.local and restart the development server.",
    );
    this.name = "OpenAIConfigurationError";
  }
}

export class OpenAIModelUnavailableError extends Error {
  constructor() {
    super(
      "OPENAI_MODEL is invalid or unavailable for this API project. Set an accessible model name in .env.local and restart the development server.",
    );
    this.name = "OpenAIModelUnavailableError";
  }
}

export class OpenAIAuthenticationError extends Error {
  constructor() {
    super(
      "OpenAI API authentication failed. Check OPENAI_API_KEY in .env.local and restart the development server.",
    );
    this.name = "OpenAIAuthenticationError";
  }
}

export class OpenAIRequestError extends Error {
  constructor() {
    super(
      "OpenAI API request failed. Check the API service status, usage limits, and network connection before retrying.",
    );
    this.name = "OpenAIRequestError";
  }
}

export function isOpenAIConfigured() {
  return Boolean(process.env.OPENAI_API_KEY?.trim());
}

export function getOpenAIModel() {
  return process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
}

export function createOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    throw new OpenAIConfigurationError();
  }

  return new OpenAI({
    apiKey,
    timeout: 60_000,
    maxRetries: 2,
  });
}

export function toSafeOpenAIError(error: unknown) {
  if (error instanceof OpenAIConfigurationError) {
    return error;
  }

  if (
    error instanceof OpenAI.NotFoundError ||
    error instanceof OpenAI.PermissionDeniedError ||
    (error instanceof OpenAI.BadRequestError &&
      (error.param === "model" ||
        error.code?.toLowerCase().includes("model") === true))
  ) {
    return new OpenAIModelUnavailableError();
  }

  if (error instanceof OpenAI.AuthenticationError) {
    return new OpenAIAuthenticationError();
  }

  return new OpenAIRequestError();
}
