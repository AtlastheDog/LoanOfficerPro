# Be sure to restart your server when you modify this file.

# Avoid CORS issues when API is called from the frontend app.
# Handle Cross-Origin Resource Sharing (CORS) in order to accept cross-origin Ajax requests.
#
# Read more: https://github.com/cyu/rack-cors

Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    # Frontend origins:
    # - React dev servers commonly run on 3000 (CRA), 5173 (Vite), 3001, etc.
    # - In production, set FRONTEND_ORIGINS to your actual domains.
    allowed_origins = ENV.fetch("FRONTEND_ORIGINS", "").split(",").map(&:strip).reject(&:empty?)

    dev_origins = [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
      "http://localhost:5173",
      "http://127.0.0.1:5173"
    ]

    origins(*(allowed_origins.presence || dev_origins))

    resource "*",
      headers: :any,
      expose: ["Authorization"],
      methods: %i[get post put patch delete options head],
      max_age: 600
      # credentials: true
      #
      # ^ Keep this commented-out if you are sending JWTs via the Authorization header
      #   (typical for your setup).
      #   Turn it ON only if you’re doing cookie-based auth (with fetch(..., { credentials: "include" })).
  end
end
