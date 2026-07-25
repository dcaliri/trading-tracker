class Api::V1::DashboardController < Api::V1::BaseController
  def pnls
    period = params[:period] || "today"
    data = DashboardService.new.pnls(period, start_date: params[:start_date], end_date: params[:end_date])
    render json: data
  end

  def equity_curve
    period = params[:period] || "today"
    data = DashboardService.new.equity_curve(period, start_date: params[:start_date], end_date: params[:end_date])
    render json: data
  end

  def by_symbol
    period = params[:period] || "today"
    data = DashboardService.new.by_symbol(period, start_date: params[:start_date], end_date: params[:end_date])
    render json: data
  end

  def close_all_pnl
    period = params[:period] || "today"
    data = DashboardService.new.close_all_pnl(period, start_date: params[:start_date], end_date: params[:end_date])
    render json: data
  end

  def daily_breakdown
    start_date = params[:start_date]
    end_date = params[:end_date]
    data = DashboardService.new.daily_breakdown(start_date: start_date, end_date: end_date)
    render json: data
  end
end
