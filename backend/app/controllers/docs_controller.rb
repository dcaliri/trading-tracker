class DocsController < ApplicationController
  def index
    render file: Rails.root.join("public", "openapi.html"), layout: false
  end
end
