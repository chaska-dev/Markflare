-- api_tokens used to store every token in full. Only its preview is needed, so
-- existing rows are cut down to it; the tokens themselves keep working.
UPDATE api_tokens SET token = substr(token, 1, 12) || '...' || substr(token, -8) WHERE length(token) > 24;
