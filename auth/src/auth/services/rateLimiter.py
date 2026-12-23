import redis


RATE_LIMIT_SCRIPT = """
local count = redis.call('INCR', KEYS[1])

if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end

local ttl = redis.call('TTL', KEYS[1])

return {count, ttl}
"""


class RateLimiter:

    """
    Implement a fixed window counter: for every request maintain a Redis key ratelimit:{endpoint}:{client_ip} 
    which holds an integer and expiration.

    The complication is that INCR and EXPIRE must execute together.
    Otherwise, if the application fails between those two commands, we could end up with a counter that never expires.
    """
    def __init__(self, client: redis.Redis):
        self.client = client
        self._script = client.register_script(RATE_LIMIT_SCRIPT)

    def check(
        self,
        key: str,
        limit: int,
        window_seconds: int,
    ) -> tuple[bool, int]:
        '''
        Update counter and return wether the request is allowed or not
        '''
        count, ttl = self._script(
            keys=[key],
            args=[window_seconds],
        )

        return count <= limit, max(1, ttl)