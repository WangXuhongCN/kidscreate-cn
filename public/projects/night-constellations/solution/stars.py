import random
import turtle


STAR_COUNT = 60


def draw_star(x, y, size):
    turtle.penup()
    turtle.goto(x, y)
    turtle.dot(size, "#fff3b0")


def draw_constellation(points):
    turtle.pencolor("#8ecae6")
    turtle.pensize(2)
    turtle.penup()
    turtle.goto(points[0])
    turtle.pendown()

    for x, y in points[1:]:
        turtle.goto(x, y)

    turtle.penup()
    for x, y in points:
        turtle.goto(x, y)
        turtle.dot(9, "#ffffff")


def main():
    turtle.setup(width=720, height=480)
    turtle.title("飞鸟星座")
    turtle.bgcolor("#101d42")
    turtle.speed(0)
    turtle.hideturtle()
    random.seed(21)

    for _ in range(STAR_COUNT):
        x = random.randint(-320, 320)
        y = random.randint(-200, 200)
        size = random.randint(3, 7)
        draw_star(x, y, size)

    constellation = [
        (-190, 40),
        (-110, 120),
        (-30, 30),
        (60, 110),
        (170, -20),
    ]
    draw_constellation(constellation)
    turtle.done()


if __name__ == "__main__":
    main()
