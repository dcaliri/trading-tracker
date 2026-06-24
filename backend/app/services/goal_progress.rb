class GoalProgress
  attr_reader :goal, :actual_pnl

  def initialize(goal, actual_pnl, now = Time.current)
    @goal = goal
    @actual_pnl = actual_pnl
    @now = now
  end

  def progress_percentage
    return 0.0 if goal.target_pnl.zero?

    [(actual_pnl / goal.target_pnl * 100).round(2), 100].min
  end

  def achieved?
    actual_pnl >= goal.target_pnl
  end

  def time_elapsed_percentage
    current_date = @now.to_date
    return 0.0 if current_date < goal.start_date
    return 100.0 if current_date > goal.end_date

    case goal.period_type
    when "weekly"
      total_trading_days = 5.0
      elapsed_trading_days = [(current_date - goal.start_date).to_i + 1, 5].min
      elapsed_trading_days = [elapsed_trading_days, 0].max
      [(elapsed_trading_days / total_trading_days * 100).round(2), 100].min
    when "daily"
      return 100.0
    else
      total_trading_days = trading_days_between(goal.start_date, goal.end_date)
      return 0.0 if total_trading_days.zero?

      elapsed_trading_days = trading_days_between(goal.start_date, current_date)
      [(elapsed_trading_days / total_trading_days.to_f * 100).round(2), 100].min
    end
  end

  def trading_days_between(start_date, end_date)
    (start_date..end_date).count { |date| date.monday? || date.tuesday? || date.wednesday? || date.thursday? || date.friday? }
  end

  def expected_progress
    return 0.0 if goal.target_pnl.zero?

    goal.target_pnl * (time_elapsed_percentage / 100.0)
  end

  def pace_pnl
    (actual_pnl - expected_progress).round(2)
  end

  def status
    return :upcoming if @now.to_date < goal.start_date
    return :completed if achieved? && @now.to_date > goal.end_date

    tolerance = expected_progress * 0.2
    if actual_pnl >= expected_progress + tolerance
      :ahead
    elsif actual_pnl >= expected_progress - tolerance
      :on_track
    else
      :behind
    end
  end

  def signal
    case status
    when :upcoming then "Upcoming"
    when :completed then "Achieved"
    when :ahead then "Ahead of pace"
    when :on_track then "On track"
    when :behind then "Behind pace"
    else "Unknown"
    end
  end

  def as_json
    {
      goal_id: goal.id,
      period_type: goal.period_type,
      target_pnl: goal.target_pnl.to_f,
      actual_pnl: actual_pnl,
      progress_percentage: progress_percentage,
      time_elapsed_percentage: time_elapsed_percentage,
      expected_progress: expected_progress.round(2),
      pace_pnl: pace_pnl,
      status: status.to_s,
      signal: signal,
      achieved: achieved?
    }
  end
end
