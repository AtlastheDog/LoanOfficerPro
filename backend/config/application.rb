# frozen_string_literal: true

require_relative "boot"

require "rails/all"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

# Ensure Devise ActiveRecord integration is loaded early enough
# so the User model responds to `devise`.
require "devise/orm/active_record"

module Backend
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 7.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    config.autoload_lib(ignore: %w[assets tasks])

    # API-only app (no views/cookies/sessions middleware by default)
    config.api_only = true

    # Background jobs
    config.active_job.queue_adapter = :sidekiq

    # Consistent date handling (recording dates, tax years, etc.)
    config.time_zone = "America/Los_Angeles"

    # CORS for Vite dev server + production frontend domain.
    # Set FRONTEND_ORIGIN in your environment:
    #   FRONTEND_ORIGIN=http://localhost:5173
    if defined?(Rack::Cors)
      config.middleware.insert_before 0, Rack::Cors do
        allow do
          origins ENV.fetch("FRONTEND_ORIGIN", "http://localhost:5173")

          resource "*",
                   headers: :any,
                   methods: %i[get post put patch delete options head],
                   expose: ["Authorization"]
        end
      end
    end
  end
end
