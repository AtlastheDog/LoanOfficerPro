# backend/config/routes.rb

Rails.application.routes.draw do
  # Health check (useful for Docker / load balancers)
  get "up" => "rails/health#show", as: :rails_health_check

  # Optional: simple root response so / doesn't 404 in dev
  root to: proc { [200, { "Content-Type" => "application/json" }, ['{"ok":true}']] }

  # -----------------------
  # API (JSON) routes
  # -----------------------
  namespace :api do
    namespace :v1 do
      # NOTE:
      # Use a scope w/ defaults so every route here returns JSON unless overridden.
      scope defaults: { format: :json } do

        # ---- Auth (your custom JSON auth endpoints) ----
        namespace :auth do
          post   :signup, to: "auth/registrations#create"
          post   :login,  to: "auth/sessions#create"
          delete :logout, to: "auth/sessions#destroy"
          get    :me,     to: "auth/sessions#me"
        end

        # ---- ATTOM Proxy (Frontend -> Rails -> ATTOM) ----
        #
        # These routes are REQUIRED if your frontend calls URLs like:
        #   /api/v1/attom/property/expandedprofile
        #   /api/v1/attom/property/attomavm/detail
        #   /api/v1/attom/transaction/allevents/detail
        #
        # They expect this controller to exist:
        #   backend/app/controllers/api/v1/attom/proxy_controller.rb
        # with actions:
        #   property
        #   transaction
        #
        namespace :attom do
          get "property/*path",    to: "proxy#property"
          get "transaction/*path", to: "proxy#transaction"
        end

        # ---- Properties (your app-level endpoints) ----
        #
        # These are still valid and useful:
        #   GET /api/v1/properties/search
        #   GET /api/v1/properties/:id
        #
        resources :properties, only: [:show] do
          collection do
            get :search
          end
        end

        # ---- CORS preflight (optional) ----
        # NOTE:
        # Keep this LAST or it can swallow other routes.
        #
        # ALSO NOTE:
        # This requires ApplicationController#preflight to exist.
        # If you don't have it, you can remove this line (Vite proxy often makes it unnecessary in dev).
        #
        match "*path", to: "application#preflight", via: :options
      end
    end
  end

  # -----------------------
  # Devise HTML routes
  # -----------------------
  # RECOMMENDED: disable in API-only apps to avoid confusion.
  # devise_for :users
end
