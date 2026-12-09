"""Keep sensitive request data out of the HTTP client and access logs."""

import logging

import httpx


class _SafeHttpLog(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        args = record.args
        if not isinstance(args, tuple) or len(args) != 5:
            return True

        if record.name == "httpx" and isinstance(args[1], httpx.URL):
            method, url, version, status, _ = args
            safe_url = url.copy_with(username=None, password=None, query=None, fragment=None)
            record.msg = 'HTTP Request: %s %s "%s %d"'
            record.args = (method, safe_url, version, status)
        elif record.name == "uvicorn.access" and isinstance(args[2], str):
            _, method, target, version, status = args
            record.args = ("-", method, target.partition("?")[0], version, status)
        return True


_safe_http_log = _SafeHttpLog()


def configure_safe_http_logging() -> None:
    for name in ("httpx", "uvicorn.access"):
        logging.getLogger(name).addFilter(_safe_http_log)
