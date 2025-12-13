require "jwt"

class JwtService
  SECRET = ENV.fetch("JWT_SECRET")

  class DecodeError < StandardError; end

  def self.encode(payload)
    # FUTURE: add exp (expiration) here
    # payload[:exp] = 24.hours.from_now.to_i
    JWT.encode(payload, SECRET, "HS256")
  end

  def self.decode(token)
    decoded, = JWT.decode(token, SECRET, true, algorithm: "HS256")
    decoded
  rescue JWT::DecodeError => e
    raise DecodeError, e.message
  end
end
