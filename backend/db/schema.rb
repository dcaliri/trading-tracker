# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2025_07_16_101000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "goals", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.date "end_date", null: false
    t.string "period_type", null: false
    t.date "start_date", null: false
    t.decimal "target_pnl", precision: 12, scale: 2, null: false
    t.datetime "updated_at", null: false
    t.index ["period_type", "start_date", "end_date"], name: "index_goals_on_period_type_and_start_date_and_end_date"
  end

  create_table "trades", force: :cascade do |t|
    t.string "broker", default: "manual", null: false
    t.datetime "closed_at"
    t.datetime "created_at", null: false
    t.string "direction", null: false
    t.decimal "entry_price", precision: 12, scale: 4, null: false
    t.decimal "exit_price", precision: 12, scale: 4
    t.string "external_id"
    t.decimal "fees", precision: 10, scale: 2, default: "0.0", null: false
    t.text "notes"
    t.datetime "opened_at", null: false
    t.decimal "pnl", precision: 12, scale: 2
    t.decimal "quantity", precision: 12, scale: 4, null: false
    t.string "ticker", null: false
    t.datetime "updated_at", null: false
    t.index ["closed_at"], name: "index_trades_on_closed_at"
    t.index ["ticker", "opened_at"], name: "index_trades_on_ticker_and_opened_at"
  end

  create_table "users", force: :cascade do |t|
    t.boolean "admin", default: false, null: false
    t.datetime "created_at", null: false
    t.string "email", default: "", null: false
    t.string "password_digest", default: "", null: false
    t.datetime "updated_at", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end
end
