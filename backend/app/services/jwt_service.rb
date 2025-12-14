require "jwt"

class JwtService
  SECRET = ENV.fetch("JWT_SECRET")

  class DecodeError < StandardError; end

  def self.encode(payload, exp: 24.hours.from_now)
    payload = payload.dup
    payload[:exp] = exp.to_i
    JWT.encode(payload, SECRET, "HS256")
  end


  def self.decode(token)
    decoded, = JWT.decode(
      token,
      SECRET,
      true,
      algorithm: "HS256"
    )
    decoded
  rescue JWT::ExpiredSignature
    raise DecodeError, "Token has expired"
  rescue JWT::DecodeError => e
    raise DecodeError, e.message
  end
end
