import SwiftUI
import WidgetKit

// The yellow of the airplane, used by the widget and the Dynamic Island.
let babelYellow = Color(red: 1.0, green: 0.81, blue: 0.15)

// The home-screen and Lock Screen widget, drawn as a boarding pass.
// Everything is read from the App Group; the app writes it after each lesson.
struct SummaryEntry: TimelineEntry {
    let date: Date
    let streak: Int
    let done: Int
    let goal: Int
    let dest: String
    let reviews: Int
    let lines: [String]
    let rank: String      // the rank name in English, e.g. "BRONZE"
    let miles: Int        // lifetime miles
    let milesFrom: Int    // the mile count where the current rank starts
    let milesTo: Int      // where the next rank starts; 0 at the top rank
    let flights: Int      // lessons ever finished (the 初便 stamp)

    // 0...1, how far the miles have got through the current rank
    var rankFraction: Double {
        guard milesTo > milesFrom else { return 1 }
        return Double(miles - milesFrom) / Double(milesTo - milesFrom)
    }

    var milesLeft: Int { max(0, milesTo - miles) }
}

struct SummaryProvider: TimelineProvider {
    func placeholder(in context: Context) -> SummaryEntry {
        SummaryEntry(date: Date(), streak: 3, done: 1, goal: 3, dest: "ソウル", reviews: 5,
                     lines: ["Babel Flight", "", ""], rank: "BRONZE", miles: 1280,
                     milesFrom: 0, milesTo: 1500, flights: 2)
    }

    func getSnapshot(in context: Context, completion: @escaping (SummaryEntry) -> Void) {
        completion(loadEntry())
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SummaryEntry>) -> Void) {
        // The app pushes new numbers after every lesson; this refresh is only a fallback.
        let next = Date().addingTimeInterval(3 * 60 * 60)
        completion(Timeline(entries: [loadEntry()], policy: .after(next)))
    }

    private func loadEntry() -> SummaryEntry {
        let d = UserDefaults(suiteName: widgetAppGroup)
        let lines = widgetLineKeys.map { d?.string(forKey: $0) ?? "" }
        let rank = d?.string(forKey: "rankEn") ?? ""
        return SummaryEntry(
            date: Date(),
            streak: d?.integer(forKey: "streak") ?? 0,
            done: d?.integer(forKey: "done") ?? 0,
            goal: max(1, d?.integer(forKey: "goal") ?? 1),
            dest: d?.string(forKey: "dest") ?? "",
            reviews: d?.integer(forKey: "reviews") ?? 0,
            lines: lines[0].isEmpty ? ["Babel Flight", "", ""] : lines,
            rank: rank.isEmpty ? "BRONZE" : rank,
            miles: d?.integer(forKey: "miles") ?? 0,
            milesFrom: d?.integer(forKey: "milesFrom") ?? 0,
            milesTo: d?.integer(forKey: "milesTo") ?? 0,
            flights: d?.integer(forKey: "flights") ?? 0)
    }
}

// The paper colours, light and dark. The ticket is drawn on the wallpaper, so the paper is the only ground.
struct TicketColors {
    let paper: Color
    let ink: Color
    let muted: Color
    let rust: Color
    let rule: Color

    static func forScheme(_ scheme: ColorScheme) -> TicketColors {
        if scheme == .dark {
            return TicketColors(
                paper: Color(red: 0.23, green: 0.18, blue: 0.13),
                ink: Color(red: 0.95, green: 0.89, blue: 0.76),
                muted: Color(red: 0.72, green: 0.63, blue: 0.52),
                rust: Color(red: 0.88, green: 0.54, blue: 0.36),
                rule: Color(red: 0.35, green: 0.28, blue: 0.21))
        }
        return TicketColors(
            paper: Color(red: 0.957, green: 0.906, blue: 0.788),
            ink: Color(red: 0.29, green: 0.20, blue: 0.14),
            muted: Color(red: 0.54, green: 0.42, blue: 0.31),
            rust: Color(red: 0.64, green: 0.33, blue: 0.18),
            rule: Color(red: 0.80, green: 0.72, blue: 0.57))
    }
}

// A thin bar that fills with the miles gained toward the next rank.
struct MilesBar: View {
    let fraction: Double
    let c: TicketColors

    var body: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(c.rule)
                Capsule()
                    .fill(LinearGradient(colors: [c.rust, babelYellow], startPoint: .leading, endPoint: .trailing))
                    .frame(width: max(6, g.size.width * CGFloat(min(1, max(0, fraction)))))
            }
        }
        .frame(height: 6)
    }
}

// The rank name in a small outlined plate, like the BRONZE on the lesson ticket.
struct RankPlate: View {
    let text: String
    let c: TicketColors

    var body: some View {
        Text(text)
            .font(.system(size: 9, weight: .heavy))
            .tracking(1.4)
            .foregroundColor(c.rust)
            .padding(.horizontal, 5)
            .padding(.vertical, 3)
            .overlay(RoundedRectangle(cornerRadius: 4).stroke(c.rust, lineWidth: 1.5))
    }
}

// A rubber stamp. It is inked (gold) once its goal is met, and empty (dashed) until then.
struct Stamp: View {
    let label: String
    let on: Bool
    let c: TicketColors

    var body: some View {
        Text(label)
            .font(.system(size: 8, weight: .heavy))
            .foregroundColor(on ? babelYellow : c.muted)
            .frame(width: 24, height: 24)
            .overlay(Circle().stroke(on ? babelYellow : c.rule,
                                     style: StrokeStyle(lineWidth: 2, dash: on ? [CGFloat]() : [CGFloat(3), CGFloat(2)])))
            .rotationEffect(.degrees(on ? -8 : 0))
    }
}

// The dashed tear line between the pass and its stub.
struct TearLine: View {
    let from: CGPoint
    let to: CGPoint
    let c: TicketColors

    var body: some View {
        Path { p in
            p.move(to: from)
            p.addLine(to: to)
        }
        .stroke(c.rule, style: StrokeStyle(lineWidth: 2, dash: [4, 4]))
    }
}

// The ring in the stub: today's lessons done out of the goal.
struct DayRing: View {
    let fraction: Double
    let done: Int
    let goal: Int
    let c: TicketColors

    var body: some View {
        ZStack {
            Circle()
                .stroke(c.rule, lineWidth: 8)
            Circle()
                .trim(from: 0, to: CGFloat(min(1, max(0, fraction))))
                .stroke(babelYellow, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .shadow(color: babelYellow.opacity(fraction >= 1 ? 0.7 : 0), radius: 4)
            VStack(spacing: 0) {
                Text("\(done)/\(goal)")
                    .font(.system(size: 19, weight: .heavy, design: .rounded))
                    .monospacedDigit()
                    .foregroundColor(c.ink)
                Text("今日")
                    .font(.system(size: 9))
                    .foregroundColor(c.muted)
            }
        }
        .frame(width: 74, height: 74)
    }
}

// A plain ring that fills up as today's lessons get done (the Dynamic Island and Lock Screen card use it).
struct ProgressRing: View {
    let fraction: Double
    let lineWidth: CGFloat

    var body: some View {
        ZStack {
            Circle()
                .stroke(Color.secondary.opacity(0.25), lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: CGFloat(min(1, max(0, fraction))))
                .stroke(babelYellow, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
        }
    }
}

// The small widget: the streak and the rank on the pass, the next destination on the stub below the tear line.
struct SmallTicket: View {
    @Environment(\.colorScheme) private var scheme
    let e: SummaryEntry

    var body: some View {
        let c = TicketColors.forScheme(scheme)
        GeometryReader { g in
            let stubH: CGFloat = 66
            let splitY = g.size.height - stubH
            ZStack {
                c.paper
                VStack(spacing: 0) {
                    // The pass: fixed height above the tear line, so nothing reaches the stub.
                    VStack(alignment: .leading, spacing: 0) {
                        HStack(spacing: 8) {
                            Text("搭乗券")
                                .font(.system(size: 10, weight: .heavy))
                                .tracking(1)
                                .foregroundColor(c.muted)
                            Spacer(minLength: 0)
                            Image(systemName: "airplane")
                                .resizable()
                                .scaledToFit()
                                .foregroundColor(babelYellow)
                                .frame(width: 16, height: 16)
                            RankPlate(text: e.rank, c: c)
                        }
                        HStack(alignment: .firstTextBaseline, spacing: 3) {
                            Text("\(e.streak)")
                                .font(.system(size: 40, weight: .heavy, design: .rounded))
                                .monospacedDigit()
                                .foregroundColor(c.ink)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)
                            Text("日連続")
                                .font(.system(size: 13, weight: .bold))
                                .foregroundColor(c.ink)
                        }
                        .padding(.top, 4)
                        MilesBar(fraction: e.rankFraction, c: c)
                            .padding(.top, 6)
                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, 14)
                    .padding(.top, 12)
                    .frame(height: splitY, alignment: .topLeading)

                    // The stub: the destination and the goal, fixed height below the tear line.
                    VStack(alignment: .leading, spacing: 5) {
                        Text("次の目的地")
                            .font(.system(size: 9, weight: .heavy))
                            .tracking(1)
                            .foregroundColor(c.muted)
                        Text(e.dest.isEmpty ? "Babel Flight" : e.dest)
                            .font(.system(size: 15, weight: .heavy))
                            .foregroundColor(c.ink)
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                        HStack(spacing: 4) {
                            ForEach(0..<max(1, e.goal), id: \.self) { i in
                                RoundedRectangle(cornerRadius: 3)
                                    .fill(i < e.done ? babelYellow : c.rule)
                                    .frame(height: 6)
                            }
                        }
                        .padding(.top, 2)
                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, 14)
                    .padding(.top, 10)
                    .frame(height: stubH, alignment: .topLeading)
                }

                TearLine(from: CGPoint(x: 14, y: splitY), to: CGPoint(x: g.size.width - 14, y: splitY), c: c)

                // Two bites on the tear line, so the stub reads as a torn-off half.
                Circle().frame(width: 18, height: 18)
                    .position(x: 0, y: splitY)
                    .blendMode(.destinationOut)
                Circle().frame(width: 18, height: 18)
                    .position(x: g.size.width, y: splitY)
                    .blendMode(.destinationOut)
            }
            .compositingGroup()
            .ticketClip()
        }
    }
}

// The medium widget: the route on the pass, the rank progress and stamps, and the ring on the stub.
struct MediumTicket: View {
    @Environment(\.colorScheme) private var scheme
    let e: SummaryEntry

    var body: some View {
        let c = TicketColors.forScheme(scheme)
        GeometryReader { g in
            let stubW: CGFloat = 112
            let splitX = g.size.width - stubW
            ZStack {
                c.paper
                HStack(spacing: 0) {
                    // The pass
                    VStack(alignment: .leading, spacing: 0) {
                        HStack {
                            Text("搭乗券 · 日常会話")
                                .font(.system(size: 10, weight: .heavy))
                                .tracking(1)
                                .foregroundColor(c.muted)
                            Spacer()
                            RankPlate(text: e.rank, c: c)
                        }
                        // The route line is HND and the plane only; the destination gets a full-width line below it.
                        HStack(spacing: 10) {
                            Text("HND")
                                .font(.system(size: 22, weight: .heavy, design: .rounded))
                                .foregroundColor(c.ink)
                            ZStack {
                                Capsule().fill(c.rule).frame(height: 2)
                                Image(systemName: "airplane")
                                    .resizable()
                                    .scaledToFit()
                                    .foregroundColor(babelYellow)
                                    .frame(width: 20, height: 20)
                            }
                            .frame(maxWidth: .infinity)
                        }
                        .padding(.top, 6)
                        HStack(alignment: .firstTextBaseline, spacing: 8) {
                            Text("目的地")
                                .font(.system(size: 9, weight: .heavy))
                                .tracking(1)
                                .foregroundColor(c.muted)
                            Text(e.dest.isEmpty ? "—" : e.dest)
                                .font(.system(size: 17, weight: .heavy))
                                .foregroundColor(c.ink)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)
                        }
                        .padding(.top, 6)
                        HStack(spacing: 8) {
                            MilesBar(fraction: e.rankFraction, c: c)
                            Text(e.milesTo > 0 ? "あと\(e.milesLeft)マイル" : "最高ランク")
                                .font(.system(size: 9, weight: .bold))
                                .foregroundColor(c.muted)
                                .lineLimit(1)
                                .fixedSize()
                        }
                        .padding(.top, 8)
                        Spacer(minLength: 0)
                        HStack(alignment: .bottom) {
                            HStack(spacing: 12) {
                                VStack(alignment: .leading, spacing: 3) {
                                    Text("連続")
                                        .font(.system(size: 9, weight: .heavy))
                                        .foregroundColor(c.muted)
                                    Text("\(e.streak)日")
                                        .font(.system(size: 14, weight: .heavy))
                                        .monospacedDigit()
                                        .foregroundColor(c.ink)
                                }
                                VStack(alignment: .leading, spacing: 3) {
                                    Text("復習")
                                        .font(.system(size: 9, weight: .heavy))
                                        .foregroundColor(c.muted)
                                    Text("\(e.reviews)フレーズ")
                                        .font(.system(size: 14, weight: .heavy))
                                        .monospacedDigit()
                                        .foregroundColor(c.ink)
                                }
                            }
                            Spacer(minLength: 4)
                            HStack(spacing: 6) {
                                Stamp(label: "初便", on: e.flights >= 1, c: c)
                                Stamp(label: "3日", on: e.streak >= 3, c: c)
                                Stamp(label: "7日", on: e.streak >= 7, c: c)
                            }
                        }
                    }
                    .padding(.leading, 18)
                    .padding(.trailing, 14)
                    .padding(.vertical, 12)
                    .frame(width: splitX)

                    // The stub
                    VStack(spacing: 8) {
                        DayRing(fraction: Double(e.done) / Double(max(1, e.goal)),
                                done: e.done, goal: e.goal, c: c)
                        Text("搭乗")
                            .font(.system(size: 9, weight: .heavy))
                            .tracking(1)
                            .foregroundColor(c.muted)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }

                TearLine(from: CGPoint(x: splitX, y: 14), to: CGPoint(x: splitX, y: g.size.height - 14), c: c)

                // Bites at the top and bottom of the tear line
                Circle().frame(width: 18, height: 18)
                    .position(x: splitX, y: 0)
                    .blendMode(.destinationOut)
                Circle().frame(width: 18, height: 18)
                    .position(x: splitX, y: g.size.height)
                    .blendMode(.destinationOut)
            }
            .compositingGroup()
            .ticketClip()
        }
    }
}

// The ticket fills the widget, so it takes the widget's own corners on iOS 17 and later.
extension View {
    @ViewBuilder
    func ticketClip() -> some View {
        if #available(iOS 17.0, *) {
            self.clipShape(ContainerRelativeShape())
        } else {
            self.clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        }
    }
}

// On iOS 17 and later the ticket sits on the wallpaper with no card behind it.
extension View {
    @ViewBuilder
    func ticketContainer() -> some View {
        if #available(iOS 17.0, *) {
            self.containerBackground(for: .widget) { Color.clear }
        } else {
            self
        }
    }
}

struct SummaryView: View {
    @Environment(\.widgetFamily) private var family
    var entry: SummaryEntry

    private var fraction: Double {
        Double(entry.done) / Double(max(1, entry.goal))
    }

    var body: some View {
        switch family {
        case .accessoryCircular:
            Gauge(value: min(1, fraction)) {
                Image(systemName: "airplane")
            } currentValueLabel: {
                Text("\(entry.done)")
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .padding(4)
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text("Babel Flight").font(.headline)
                Text("今日 \(entry.done)/\(entry.goal) ・ 連続\(entry.streak)日").font(.caption)
                if !entry.dest.isEmpty {
                    Text("→ \(entry.dest)").font(.caption2)
                }
            }
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
        case .systemMedium:
            MediumTicket(e: entry).ticketContainer()
        default:
            SmallTicket(e: entry).ticketContainer()
        }
    }
}

// The widget on iOS 17 and later: the ticket fills the widget, with no system margin around it.
@available(iOS 17.0, *)
struct BabelWidgetEdge: Widget {
    let kind = "BabelWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SummaryProvider()) { entry in
            SummaryView(entry: entry)
        }
        .configurationDisplayName("Babel Flight")
        .description("連続日数・ランク・次の目的地")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}

// The same widget on earlier iOS versions, with the system margin.
struct BabelWidgetFramed: Widget {
    let kind = "BabelWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SummaryProvider()) { entry in
            SummaryView(entry: entry)
        }
        .configurationDisplayName("Babel Flight")
        .description("連続日数・ランク・次の目的地")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
    }
}

// The widget bundle: the home-screen widget, and the Dynamic Island / Lock Screen card during a lesson.
@main
struct BabelWidgetBundle: WidgetBundle {
    var body: some Widget {
        if #available(iOS 17.0, *) {
            BabelWidgetEdge()
        } else {
            BabelWidgetFramed()
        }
        BabelLiveActivity()
    }
}
