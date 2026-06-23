class DashboardChannel < ApplicationCable::Channel
  def subscribed
    stream_from "dashboard"
    transmit({ event: "subscribed", data: DashboardService.new.pnls })
  end
end
